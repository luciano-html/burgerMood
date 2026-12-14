"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { openCashSummary } from "@/components/admin/cash-summary";
import { panelFetch } from "@/components/admin/panel-api";
import { getOrderTotalPatties } from "@/lib/supplies";
import { buildCustomerWhatsappUrl } from "@/lib/whatsapp";
import { sendWsp } from "@/lib/wsp-send";
import type { AppStateSnapshot, Order, OrderStatus } from "@/types/domain";

function playNewOrderChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.26);
    });
  } catch {
    // El navegador bloquea audio si aún no hubo interacción del usuario
  }
}

export function sortOrdersOldestFirst(list: Order[]): Order[] {
  return [...list].sort((a, b) => {
    const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    if (diff !== 0) return diff;
    return a.code.localeCompare(b.code, undefined, { numeric: true });
  });
}

interface PanelOrdersOptions {
  initialState: AppStateSnapshot;
  state: AppStateSnapshot;
  refresh: () => Promise<void>;
  unlocked: boolean;
  onUnauthorized: () => void;
}

/** Listas del tablero (FIFO), acciones sobre pedidos, aviso sonoro y lo que entra en el cierre. */
export function usePanelOrders({ initialState, state, refresh, unlocked, onUnauthorized }: PanelOrdersOptions) {
  const { orders } = state;
  const tableSessions = state.table_sessions ?? [];
  const [searchQuery, setSearchQuery] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);
  const [deletedOrderUndo, setDeletedOrderUndo] = useState<Order | null>(null);
  const [busyOrderCode, setBusyOrderCode] = useState<string | null>(null);

  const seenOrderIdsRef = useRef<Set<string>>(new Set(initialState.orders.map((o) => o.id)));
  const primedOrdersRef = useRef(false);

  useEffect(() => {
    // Los pedidos solo llegan con scope "admin" (PIN válido). La primera carga no hace sonar la alerta.
    if (state.scope !== "admin") return;
    const wasPrimed = primedOrdersRef.current;
    primedOrdersRef.current = true;
    let hasNewCustomerOrder = false;
    for (const order of orders) {
      if (!seenOrderIdsRef.current.has(order.id)) {
        seenOrderIdsRef.current.add(order.id);
        if (order.status === "pending_wsp" && !order.wsp_confirmed && order.source !== "pos") {
          hasNewCustomerOrder = true;
        }
      }
    }
    if (wasPrimed && unlocked && soundEnabled && hasNewCustomerOrder) {
      playNewOrderChime();
    }
  }, [orders, soundEnabled, unlocked, state.scope]);

  const handleServeRound = async (order: Order) => {
    setBusyOrderCode(order.code);
    setTableError(null);
    try {
      await panelFetch(`/api/tables/${order.table_session_id}`, {
        method: "POST",
        body: { action: "serve_round", code: order.code },
        onUnauthorized,
      });
    } catch (err) {
      setTableError(err instanceof Error ? err.message : "No se pudo marcar la ronda.");
    } finally {
      await refresh();
      setBusyOrderCode(null);
    }
  };

  const patchOrder = async (code: string, body: unknown) => {
    setBusyOrderCode(code);
    try {
      const res = await fetch(`/api/orders/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (res.ok) await refresh();
    } finally {
      setBusyOrderCode(null);
    }
  };

  const handleOrderStatus = (code: string, status: OrderStatus) => patchOrder(code, { status });

  const handleSetShipping = (code: string, shipping: { zoneId: string } | { manualFee: number }) =>
    patchOrder(
      code,
      "zoneId" in shipping
        ? { delivery_zone_id: shipping.zoneId }
        : { delivery_zone_id: "manual", delivery_fee: shipping.manualFee }
    );

  const handleToggleWspConfirmed = (code: string, nextConfirmed: boolean) =>
    patchOrder(code, { wsp_confirmed: nextConfirmed });

  const handleConfirmSaleAndSendLink = (order: Order) => {
    // Se manda primero (dentro del toque del usuario) para que el navegador no bloquee la apertura.
    if (order.customer_phone.trim()) {
      sendWsp(buildCustomerWhatsappUrl(order, { confirmed: true, trackingOnly: true }), order.customer_name);
    }
    void handleToggleWspConfirmed(order.code, true);
  };

  const handleUndoDeleteOrder = async () => {
    if (!deletedOrderUndo) return;
    const toRestore = deletedOrderUndo;
    setDeletedOrderUndo(null);
    const res = await fetch("/api/orders/restore", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ order: toRestore }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      await refresh();
    }
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        (o.address && o.address.toLowerCase().includes(q)) ||
        (o.delivery_zone_name && o.delivery_zone_name.toLowerCase().includes(q))
    );
  }, [orders, searchQuery]);

  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== "cancelled" && o.status !== "served" && !o.closure_id).length,
    [orders]
  );

  // Numeración FIFO real (#1, #2, #3...) sobre todas las órdenes en Pendiente
  const pendingQueueMap = useMemo(() => {
    const allPendingSorted = sortOrdersOldestFirst(orders.filter((o) => o.status === "pending_wsp"));
    return new Map(allPendingSorted.map((o, idx) => [o.id, idx + 1]));
  }, [orders]);

  const pendingOrders = useMemo(
    () => sortOrdersOldestFirst(filteredOrders.filter((o) => o.status === "pending_wsp")),
    [filteredOrders]
  );
  const preparingOrders = useMemo(
    () => sortOrdersOldestFirst(filteredOrders.filter((o) => o.status === "preparing")),
    [filteredOrders]
  );
  const preparingPatties = useMemo(
    () => preparingOrders.reduce((sum, o) => sum + getOrderTotalPatties(o), 0),
    [preparingOrders]
  );
  const deliveringOrders = useMemo(
    () =>
      sortOrdersOldestFirst(
        filteredOrders.filter(
          (o) => (o.status === "delivering" || o.status === "ready_pickup") && o.fulfillment_type === "delivery"
        )
      ),
    [filteredOrders]
  );
  const readyPickupOrders = useMemo(
    () =>
      sortOrdersOldestFirst(
        filteredOrders.filter(
          (o) => (o.status === "ready_pickup" || o.status === "delivering") && o.fulfillment_type === "pickup"
        )
      ),
    [filteredOrders]
  );
  const completedOrders = filteredOrders.filter((o) => o.status === "completed" && !o.closure_id);
  const cash = useMemo(() => openCashSummary(orders, tableSessions), [orders, tableSessions]);
  const inFlightForClosure = useMemo(
    () => ({
      preparing: orders.filter((o) => o.status === "preparing" && o.source !== "table").length,
      delivering: orders.filter(
        (o) => (o.status === "delivering" || o.status === "ready_pickup") && o.fulfillment_type === "delivery"
      ).length,
      readyPickup: orders.filter(
        (o) => (o.status === "ready_pickup" || o.status === "delivering") && o.fulfillment_type === "pickup"
      ).length,
    }),
    [orders]
  );

  return {
    searchQuery,
    setSearchQuery,
    soundEnabled,
    setSoundEnabled,
    tableError,
    busyOrderCode,
    deletedOrderUndo,
    setDeletedOrderUndo,
    handleServeRound,
    handleOrderStatus,
    handleSetShipping,
    handleToggleWspConfirmed,
    handleConfirmSaleAndSendLink,
    handleUndoDeleteOrder,
    activeOrdersCount,
    pendingQueueMap,
    pendingOrders,
    preparingOrders,
    preparingPatties,
    deliveringOrders,
    readyPickupOrders,
    completedOrders,
    cash,
    inFlightForClosure,
  };
}

export type PanelOrders = ReturnType<typeof usePanelOrders>;
