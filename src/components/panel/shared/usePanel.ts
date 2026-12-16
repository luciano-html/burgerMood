"use client";

import { useState } from "react";
import { useAdminSession } from "@/components/admin/hooks/useAdminSession";
import { usePanelOrders } from "@/components/admin/hooks/usePanelOrders";
import { useStoreSwitch } from "@/components/admin/hooks/useStoreSwitch";
import { useTables } from "@/components/admin/hooks/useTables";
import { useAppState } from "@/hooks/useAppState";
import type { AppStateSnapshot, Order } from "@/types/domain";

export type Section = "orders" | "tables" | "menu" | "earnings" | "settings";

export const SECTION_LABELS: Record<Section, string> = {
  orders: "Pedidos",
  tables: "Mesas",
  menu: "Carta",
  earnings: "Ganancias",
  settings: "Configuración",
};

/** Todo lo que una versión del panel necesita, sin decidir cómo se ve. */
export function usePanel(initialState: AppStateSnapshot) {
  const [section, setSection] = useState<Section>("orders");
  const session = useAdminSession((role) => setSection(role === "waiter" ? "tables" : "orders"));
  const { state, setState, refresh, offline } = useAppState(initialState, session.unlocked, {
    // Si la sesión se cae (venció, cambió el PIN), vuelve al PIN en vez de mostrar el tablero vacío
    onSessionLost: session.handleUnauthorized,
  });
  const { settings, products } = state;
  const sessions = state.table_sessions ?? [];
  const orders = usePanelOrders({
    initialState,
    state,
    refresh,
    unlocked: session.unlocked,
    onUnauthorized: session.handleUnauthorized,
  });
  const store = useStoreSwitch({ settings, setState, refresh, onUnauthorized: session.handleUnauthorized });
  const tables = useTables({
    settings,
    sessions,
    orders: state.orders,
    onRefresh: refresh,
    onUnauthorized: session.handleUnauthorized,
  });

  // Diálogos abiertos
  const [ticket, setTicket] = useState<Order | null>(null);
  const [editing, setEditing] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState<Order | null>(null);
  const [posOpen, setPosOpen] = useState(false);
  const [closeCashOpen, setCloseCashOpen] = useState(false);
  const [report, setReport] = useState<{ open: boolean; orderCode?: string }>({ open: false });

  const sections: Section[] = session.isWaiter
    ? ["tables", "orders"]
    : ["orders", "tables", "menu", "earnings", "settings"];

  return {
    session,
    isWaiter: session.isWaiter,
    state,
    settings,
    products,
    categories: settings.categories ?? [],
    refresh,
    offline,
    orders,
    store,
    tables,
    section,
    setSection,
    sections,
    ticket,
    setTicket,
    editing,
    setEditing,
    deleting,
    setDeleting,
    posOpen,
    setPosOpen,
    closeCashOpen,
    setCloseCashOpen,
    report,
    setReport,
  };
}

export type Panel = ReturnType<typeof usePanel>;
