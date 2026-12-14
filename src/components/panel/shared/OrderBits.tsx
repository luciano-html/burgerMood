"use client";

import React from "react";
import { MapPin, MessageSquareWarning, Store, Truck, Armchair } from "lucide-react";
import { isShippingPending } from "@/components/admin/hooks/useOrderActions";
import { PaymentChip } from "@/components/admin/status";
import { STAGES, type Stage } from "@/components/panel/shared/flow";
import { formatARS } from "@/lib/format";
import type { Order } from "@/types/domain";

/** Espera en minutos y su tono: a los 5 avisa, a los 10 apura (solo mientras falta contestar). */
export function waitOf(order: Order) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000));
  const urgent = order.status === "pending_wsp" && !order.wsp_confirmed;
  const tone = urgent && minutes >= 10 ? "text-danger" : urgent && minutes >= 5 ? "text-warn" : "text-ink-soft";
  return { minutes, tone, label: minutes < 1 ? "recién" : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h` };
}

export function StageChip({ stage }: { stage: Stage }) {
  const { label, tone, icon: Icon } = STAGES[stage];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ${tone}`}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

/** «Delivery · Zona 2 · $ 2.500», «Retiro» o la mesa. */
export function Delivery({ order }: { order: Order }) {
  if (order.source === "table") {
    return (
      <span className="inline-flex items-center gap-1">
        <Armchair className="h-3.5 w-3.5 shrink-0" />
        Ronda de mesa
      </span>
    );
  }
  if (order.fulfillment_type !== "delivery") {
    return (
      <span className="inline-flex items-center gap-1">
        <Store className="h-3.5 w-3.5 shrink-0" />
        Retiro
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1">
      <Truck className="h-3.5 w-3.5 shrink-0" />
      {isShippingPending(order) ? (
        <strong className="text-orange-deep">Envío a confirmar</strong>
      ) : (
        <>
          {order.delivery_zone_name ?? "Envío"} · {formatARS(order.delivery_fee)}
        </>
      )}
    </span>
  );
}

export function Money({ order, className = "" }: { order: Order; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap ${className}`}>
      <PaymentChip method={order.payment_method} />
      <strong className="tabular-nums">{formatARS(order.total)}</strong>
    </span>
  );
}

export function hasNotes(order: Order): boolean {
  return order.items.some((i) => i.comment.trim() || (i.removed_ingredients?.length ?? 0) > 0);
}

export function NotesFlag({ order }: { order: Order }) {
  if (!hasNotes(order)) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-warn-tint px-2 py-0.5 text-xs font-bold text-warn">
      <MessageSquareWarning className="h-3.5 w-3.5" />
      Comentarios
    </span>
  );
}

export function addressLine(order: Order): React.ReactNode {
  return order.fulfillment_type === "delivery" ? (
    <>
      <MapPin className="mr-1 inline h-3.5 w-3.5" />
      {order.address?.trim() || "Sin dirección cargada"}
    </>
  ) : null;
}

export function itemsText(order: Order): string {
  return order.items
    .map((i) => `${i.quantity}× ${i.name}${!i.combo_items?.length && i.patties > 0 ? ` ${i.variantLabel}` : ""}`)
    .join(" · ");
}
