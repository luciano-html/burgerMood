"use client";

import React from "react";
import { Check, MessageSquareWarning, Printer } from "lucide-react";
import { StateChip } from "@/components/admin/status";
import { minutesAgo } from "@/lib/format";
import { getOrderTotalPatties } from "@/lib/supplies";
import type { Order } from "@/types/domain";

/** Ronda de mesa en la cocina. No se edita ni se borra desde Pedidos: eso se hace en Mesas. */
export function RoundOrderCard({
  order,
  busy,
  onServe,
  onPrint,
}: {
  order: Order;
  busy: boolean;
  /** Sin esto la tarjeta es de solo lectura (mozo mirando Pedidos). */
  onServe?: () => void;
  onPrint: () => void;
}) {
  const patties = getOrderTotalPatties(order);

  return (
    <article className="rounded-2xl border-2 border-orange-deep bg-surface p-3">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-extrabold leading-tight">
          {order.customer_name} · Ronda {order.round_number}
          {order.waiter_name ? ` · ${order.waiter_name}` : ""}
        </h3>
        <span className="shrink-0 text-xs tabular-nums text-ink-muted">{minutesAgo(order.created_at)}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
        <StateChip state="kitchen">Salón</StateChip>
        <span className="font-mono font-bold text-ink-soft">#{order.code}</span>
        {patties > 0 && <span className="font-bold tabular-nums text-orange-deep">{patties} med.</span>}
      </div>
      <ul className="mt-2 space-y-1.5 border-t border-line pt-2 text-sm">
        {order.items.map((item, idx) => (
          <li key={`${item.productId}-${idx}`}>
            <p className="font-bold">
              {item.quantity}x {item.name}
              {item.patties > 0 && !item.combo_items?.length ? ` (${item.variantLabel})` : ""}
            </p>
            {item.comment.trim() && (
              <p className="mood-note mt-1 flex items-start gap-1.5 px-2.5 py-1">
                <MessageSquareWarning className="mt-0.5 h-4 w-4 shrink-0" />
                {item.comment.trim()}
              </p>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        {onServe && (
          <button type="button" disabled={busy} onClick={onServe} className="mood-btn min-h-11 flex-1 text-sm">
            <Check className="h-4 w-4" />
            Marcar servida
          </button>
        )}
        <button type="button" onClick={onPrint} className="mood-btn-2">
          <Printer className="h-4 w-4" />
          Comanda
        </button>
      </div>
    </article>
  );
}
