"use client";

import { useEffect, useState } from "react";
import { getOrderTotalPatties } from "@/lib/supplies";
import type { Order } from "@/types/domain";

/** ¿Delivery sin envío fijado? Hay que elegir zona o monto antes de pedir la confirmación. */
export function isShippingPending(order: Order): boolean {
  return order.fulfillment_type === "delivery" && !order.delivery_zone_id && !(order.delivery_fee > 0);
}

/** Todo lo que una tarjeta de pedido necesita saber, sin decidir cómo se ve. */
export function useOrderActions(order: Order, options: { isWspFlow: boolean; canSetShipping: boolean }) {
  const { isWspFlow, canSetShipping } = options;
  const hasPhone = Boolean(order.customer_phone.trim());
  const [manualShipping, setManualShipping] = useState("");
  // Aviso "salió el cadete": solo marca visual en esta pantalla (no se guarda).
  const [onTheWaySent, setOnTheWaySent] = useState(false);
  // Aviso del seguimiento desde la tarjeta contraída (pedido ya confirmado): marca visual, no se guarda.
  const [trackingSent, setTrackingSent] = useState(false);
  const canNotifyOnTheWay = hasPhone && order.status === "delivering" && order.fulfillment_type === "delivery";
  const shippingPending = isShippingPending(order);
  const needsShippingStep = isWspFlow && !order.wsp_confirmed && shippingPending && canSetShipping;
  const waitMinutes = Math.max(0, Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000));
  const waitTone =
    isWspFlow && !order.wsp_confirmed
      ? waitMinutes >= 10
        ? "font-bold text-danger"
        : waitMinutes >= 5
          ? "font-bold text-warn"
          : "text-ink-soft"
      : "text-ink-soft";
  const orderPatties = getOrderTotalPatties(order);
  const cashChange =
    order.payment_method === "cash" && order.cash_tendered && order.cash_tendered > order.total
      ? order.cash_tendered - order.total
      : 0;

  // Pedido recién llegado: el borde titila unos segundos (solo si entró hace menos de 1 minuto)
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    if (Date.now() - new Date(order.created_at).getTime() > 60_000) return;
    setFresh(true);
    const t = window.setTimeout(() => setFresh(false), 6500);
    return () => window.clearTimeout(t);
  }, [order.created_at]);

  const hasComments = order.items.some(
    (item) => item.comment.trim() || (item.removed_ingredients?.length ?? 0) > 0
  );
  const itemsSummary = order.items
    .map(
      (item) =>
        `${item.quantity}x ${item.name}${!item.combo_items?.length && item.patties > 0 ? ` (${item.variantLabel})` : ""}`
    )
    .join(" + ");

  return {
    hasPhone,
    manualShipping,
    setManualShipping,
    onTheWaySent,
    setOnTheWaySent,
    trackingSent,
    setTrackingSent,
    canNotifyOnTheWay,
    shippingPending,
    needsShippingStep,
    waitMinutes,
    waitTone,
    orderPatties,
    cashChange,
    fresh,
    hasComments,
    itemsSummary,
    confirmLabel: hasPhone ? "Enviar seguimiento al cliente" : "Marcar venta confirmada",
  };
}
