"use client";

import React from "react";
import { Check, ChevronDown, Flag, MapPin, MessageCircle, Pencil, Printer, Store, Trash2, Undo2 } from "lucide-react";
import { useOrderActions } from "@/components/admin/hooks/useOrderActions";
import { PAYMENT_LABELS } from "@/components/admin/status";
import { getFlow } from "@/components/panel/shared/flow";
import { Delivery, StageChip, waitOf } from "@/components/panel/shared/OrderBits";
import type { Panel } from "@/components/panel/shared/usePanel";
import { formatARS, formatTimeAR } from "@/lib/format";
import { buildCustomerWhatsappUrl, buildOnTheWayWhatsappUrl } from "@/lib/whatsapp";
import { wspClick } from "@/lib/wsp-send";
import type { Order } from "@/types/domain";

/** El pedido completo, con todas sus acciones. Lo usan las cuatro versiones dentro de su propio marco. */
export function OrderDetail({ order, panel }: { order: Order; panel: Panel }) {
  const { orders, isWaiter, settings } = panel;
  const flow = getFlow(order, orders, isWaiter);
  const isWspFlow = order.status === "pending_wsp";
  const busy = orders.busyOrderCode === order.code;
  const card = useOrderActions(order, { isWspFlow, canSetShipping: true });
  const delivery = order.fulfillment_type === "delivery";
  const isRound = order.source === "table";
  const alias = settings.transfer_alias;

  const wsp = (url: string, label: string, onSent?: () => void, sent?: boolean) => (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        wspClick(e, url, order.customer_name);
        onSent?.();
      }}
      className="mood-btn-2 !rounded-xl"
    >
      {sent ? <Check className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
      {label}
    </a>
  );

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <StageChip stage={flow.stage} />
          <span className={`text-sm tabular-nums ${waitOf(order).tone}`}>
            {formatTimeAR(order.created_at)} hs · hace {waitOf(order).label}
          </span>
        </div>
        <h2 className="mt-2 text-xl font-extrabold leading-tight">
          <span className="font-mono text-orange-deep">#{order.code}</span> {order.customer_name}
        </h2>
        {card.hasPhone && <p className="text-sm text-ink-soft tabular-nums">{order.customer_phone}</p>}
      </div>

      <div className="rounded-xl bg-sunken p-3 text-sm">
        <p className="font-bold">
          <Delivery order={order} />
        </p>
        {delivery ? (
          <>
            <p className="mt-1 flex items-start gap-1.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              {order.address?.trim() || "Sin dirección cargada — tocá Editar"}
            </p>
            {order.address_notes?.trim() && <p className="text-ink-soft">Ref: {order.address_notes.trim()}</p>}
          </>
        ) : (
          !isRound && (
            <p className="mt-1 flex items-center gap-1.5 text-ink-soft">
              <Store className="h-4 w-4" /> Retira en el local
            </p>
          )
        )}
      </div>

      <ul className="divide-y divide-line border-y border-line">
        {order.items.map((item, index) => (
          <li key={`${item.productId}-${index}`} className="py-2 text-sm">
            <div className="flex justify-between gap-3 font-bold">
              <span>
                <span className="tabular-nums">{item.quantity}×</span> {item.name}
                {!item.combo_items?.length && item.patties > 0 && (
                  <span className="text-orange-deep"> {item.variantLabel}</span>
                )}
              </span>
              {!isRound && <span className="shrink-0 tabular-nums text-ink-soft">{formatARS(item.unitPrice * item.quantity)}</span>}
            </div>
            {item.combo_items?.map((sub, i) => (
              <p key={i} className="text-ink-soft">
                {sub.quantity * item.quantity}× {sub.name}
                {sub.patties > 0 ? ` (${sub.variantLabel})` : ""}
              </p>
            ))}
            {item.comment.trim() && <p className="mood-note mt-1">{item.comment.trim()}</p>}
          </li>
        ))}
      </ul>

      <p className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-ink-soft">
          {card.cashChange > 0 && order.cash_tendered
            ? `Efectivo: paga ${formatARS(order.cash_tendered)}, vuelto ${formatARS(card.cashChange)}`
            : PAYMENT_LABELS[order.payment_method]}
        </span>
        <strong className="text-xl tabular-nums">{formatARS(order.total)}</strong>
      </p>

      {!isWaiter && flow.needsShipping && (
        <div className="rounded-xl border border-line-strong bg-sunken p-3">
          <p className="text-sm font-extrabold">Elegí la zona de envío antes de confirmar</p>
          <select
            value=""
            disabled={busy}
            onChange={(e) => {
              if (e.target.value) void orders.handleSetShipping(order.code, { zoneId: e.target.value });
            }}
            aria-label="Zona de envío"
            className="mt-2 min-h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-sm font-bold"
          >
            <option value="">Elegir zona…</option>
            {(settings.delivery_zones ?? []).map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name} · {formatARS(zone.price)}
              </option>
            ))}
          </select>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const amount = Number(card.manualShipping.replace(/\D/g, ""));
              if (card.manualShipping.trim() === "" || !Number.isFinite(amount)) return;
              void orders.handleSetShipping(order.code, { manualFee: amount });
              card.setManualShipping("");
            }}
          >
            <input
              value={card.manualShipping}
              onChange={(e) => card.setManualShipping(e.target.value)}
              inputMode="numeric"
              placeholder="Otro monto ($)"
              aria-label="Monto de envío manual"
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line-strong bg-white px-3 text-sm"
            />
            <button type="submit" disabled={busy || card.manualShipping.trim() === ""} className="mood-btn-2 !rounded-xl">
              Fijar
            </button>
          </form>
        </div>
      )}

      {(flow.next || flow.quick) && (
        <div className="flex gap-2">
          {flow.next && (
            <button type="button" disabled={busy} onClick={flow.next.run} className={`mood-btn flex-1 !rounded-xl ${flow.next.tone ?? ""}`}>
              {flow.next.label}
            </button>
          )}
          {flow.quick && (
            <button type="button" disabled={busy} onClick={flow.quick.run} className="mood-btn-2 !min-h-12 !rounded-xl">
              <Check className="h-4 w-4" />
              {flow.quick.label}
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {!isWaiter && card.hasPhone && flow.stage === "confirmed" && (
          <>
            {order.source === "pos"
              ? wsp(buildCustomerWhatsappUrl(order, { confirmed: true, transferAlias: alias }), "Avisar al cliente", () => card.setTrackingSent(true), card.trackingSent)
              : wsp(buildCustomerWhatsappUrl(order, { confirmed: true, trackingOnly: true }), "Reenviar seguimiento")}
          </>
        )}
        {!isWaiter && card.canNotifyOnTheWay &&
          wsp(buildOnTheWayWhatsappUrl(order), card.onTheWaySent ? "Aviso enviado" : "Avisar que salió", () => card.setOnTheWaySent(true), card.onTheWaySent)}
        {!isWaiter && card.hasPhone && !isWspFlow && wsp(buildCustomerWhatsappUrl(order, { transferAlias: alias }), "WSP")}
        <button type="button" onClick={() => panel.setTicket(order)} className="mood-btn-2 !rounded-xl">
          <Printer className="h-4 w-4" />
          Imprimir comanda
        </button>
      </div>

      {!isWaiter && (
        <details className="group rounded-xl border border-line">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 text-sm font-bold text-ink-soft hover:text-ink [&::-webkit-details-marker]:hidden">
            Más acciones
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <div className="flex flex-wrap gap-2 border-t border-line p-3">
            {flow.stage === "confirmed" && (
              <button type="button" disabled={busy} onClick={() => void orders.handleToggleWspConfirmed(order.code, false)} className="mood-btn-2 !rounded-xl">
                Desmarcar confirmación
              </button>
            )}
            {flow.back && (
              <button type="button" disabled={busy} onClick={flow.back.run} className="mood-btn-2 !rounded-xl">
                <Undo2 className="h-4 w-4" />
                {flow.back.label}
              </button>
            )}
            {!isRound && (
              <>
                <button type="button" disabled={busy} onClick={() => panel.setEditing(order)} className="mood-btn-2 !rounded-xl">
                  <Pencil className="h-4 w-4" />
                  Editar pedido
                </button>
                <button
                  type="button"
                  onClick={() => panel.setReport({ open: true, orderCode: order.code })}
                  className="mood-btn-2 !rounded-xl"
                >
                  <Flag className="h-4 w-4" />
                  Reportar un problema
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => panel.setDeleting(order)}
                  className="mood-btn-2 !rounded-xl !text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                  Eliminar pedido
                </button>
              </>
            )}
          </div>
        </details>
      )}
    </div>
  );
}

/** Botón del próximo paso para listas y fichas. Si falta la zona, lleva al detalle. */
export function NextStep({ order, panel, onNeedDetail, className = "" }: { order: Order; panel: Panel; onNeedDetail: () => void; className?: string }) {
  const flow = getFlow(order, panel.orders, panel.isWaiter);
  const busy = panel.orders.busyOrderCode === order.code;
  if (flow.needsShipping) {
    return (
      <button type="button" onClick={onNeedDetail} className={`mood-btn-2 !rounded-xl !border-orange-deep !text-orange-deep ${className}`}>
        <MapPin className="h-4 w-4" />
        Elegir zona
      </button>
    );
  }
  if (!flow.next) return null;
  return (
    <button type="button" disabled={busy} onClick={flow.next.run} className={`mood-btn !min-h-11 !rounded-xl whitespace-nowrap px-4 text-sm ${flow.next.tone ?? ""} ${className}`}>
      {flow.next.label}
    </button>
  );
}
