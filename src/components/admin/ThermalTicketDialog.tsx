"use client";

import React, { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Printer } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { formatAddonsLabel } from "@/lib/addons";
import { formatARS, formatTimeAR } from "@/lib/format";
import { getOrderTotalPatties } from "@/lib/supplies";
import type { Order } from "@/types/domain";

interface ThermalTicketDialogProps {
  order: Order | null;
  onClose: () => void;
}

const TICKET_TOTALS_STORAGE_KEY = "cb_ticket_totals_v1";

function TicketReceiptContent({
  order,
  showTotals,
}: {
  order: Order;
  showTotals: boolean;
}) {
  const totalPatties = getOrderTotalPatties(order);
  const shouldShowFooter = showTotals && totalPatties > 0;
  const isRound = order.source === "table";

  return (
    <div className="mx-auto w-full max-w-[302px] border border-line bg-white p-4 font-mono text-xs text-black shadow-md print:max-w-none print:border-none print:p-0 print:shadow-none">
      {/* Cabecera */}
      <div className="border-b-2 border-dashed border-black pb-2.5 text-center">
        <p className="text-sm font-bold uppercase tracking-wider">BURGER MOOD</p>
        <p className="text-xs font-bold uppercase">COMANDA DE COCINA</p>
        {isRound ? (
          <p className="mt-1.5 text-2xl font-extrabold uppercase leading-tight tabular-nums">
            {order.customer_name} · RONDA {order.round_number}
            {order.waiter_name ? ` · ${order.waiter_name}` : ""}
          </p>
        ) : (
          <p className="mt-1.5 text-2xl font-extrabold tracking-tight tabular-nums">#{order.code}</p>
        )}
        <p className="mt-0.5 text-xs font-bold uppercase tabular-nums">
          {isRound
            ? `#${order.code} · SALÓN`
            : order.fulfillment_type === "delivery"
              ? "DELIVERY"
              : "RETIRA EN LOCAL"}{" "}
          · {formatTimeAR(order.created_at)} HS
        </p>
      </div>

      {/* Cliente y dirección destacada (las rondas de mesa no llevan) */}
      {!isRound && <div className="border-b-2 border-dashed border-black py-2.5 text-left">
        <p className="text-xs font-extrabold uppercase">CLIENTE: {order.customer_name}</p>
        {order.customer_phone.trim() && (
          <p className="mt-0.5 text-xs font-bold tabular-nums">
            TEL: {order.customer_phone.trim()}
          </p>
        )}

        {order.fulfillment_type === "delivery" ? (
          <div className="mt-2 border-2 border-black p-2">
            <p className="text-xs font-extrabold uppercase tracking-wide">
              ENVIAR A{order.delivery_zone_name ? ` (${order.delivery_zone_name})` : ""}:
            </p>
            <p className="text-sm font-extrabold uppercase leading-snug">
              {order.address?.trim() || "SIN DIRECCIÓN ESPECIFICADA"}
            </p>
            {order.address_notes?.trim() && (
              <p className="mt-0.5 text-xs font-bold uppercase">
                REF: {order.address_notes.trim()}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-1 text-xs font-extrabold uppercase">ENTREGA: RETIRA EN LOCAL</p>
        )}
      </div>}

      {/* Detalle limpio de hamburguesas / platos y modificaciones */}
      <div
        className={`space-y-3 py-3 ${
          shouldShowFooter ? "border-b-2 border-dashed border-black" : ""
        }`}
      >
        {order.items.map((item, idx) => {
          const isCombo = Boolean(item.combo_items?.length);
          const rightLabel = isCombo
            ? "PROMO"
            : item.patties > 0
              ? item.variantLabel
              : null;

          return (
            <div key={`${item.productId}-${idx}`} className="space-y-1.5">
              <div className="flex items-start justify-between gap-2 text-sm font-extrabold uppercase leading-tight">
                <span className="tabular-nums">
                  {item.quantity}x {item.name}
                </span>
                {rightLabel && <span className="shrink-0">{rightLabel}</span>}
              </div>

              {item.combo_items?.length ? (
                <div className="space-y-0.5 pl-2 text-xs font-bold uppercase tabular-nums">
                  {item.combo_items.map((sub, sIdx) => (
                    <p key={`${sub.productId}-${sIdx}`}>
                      - {sub.quantity * item.quantity}x {sub.name}
                      {sub.patties > 0 ? ` (${sub.variantLabel})` : ""}
                    </p>
                  ))}
                </div>
              ) : null}

              {item.comment.trim() && (
                <div className="border-2 border-black bg-neutral-100 px-2 py-1 text-xs font-extrabold uppercase">
                  {item.comment.trim()}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Pie opcional con total de medallones en plancha */}
      {shouldShowFooter && (
        <div className="pt-2.5 text-xs font-extrabold uppercase tabular-nums">
          <div className="flex justify-between">
            <span>TOTAL MEDALLONES PLANCHA:</span>
            <span>{totalPatties}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** Vista previa en pantalla + copia para imprimir en 80 mm (portal fuera del diálogo). */
function TicketShell({
  open,
  title,
  printLabel,
  onClose,
  toolbar,
  ticket,
}: {
  open: boolean;
  title: string;
  printLabel: string;
  onClose: () => void;
  toolbar?: React.ReactNode;
  ticket: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <>
      <Sheet open={open} onClose={onClose} title={title} closeLabel="Cerrar ticket">
        {open && (
          <>
            {toolbar}
            <div className="min-h-0 flex-1 overflow-y-auto bg-sunken p-4">{ticket}</div>
            <div className="flex gap-2 border-t border-line p-3">
              <button type="button" onClick={onClose} className="mood-btn-2 min-h-12">
                Cerrar
              </button>
              <button type="button" onClick={() => window.print()} className="mood-btn flex-1">
                <Printer className="h-5 w-5" />
                {printLabel}
              </button>
            </div>
          </>
        )}
      </Sheet>

      {mounted &&
        open &&
        createPortal(
          <div id="thermal-ticket-print-root" aria-hidden="true">
            {ticket}
          </div>,
          document.body
        )}
    </>
  );
}

export function ThermalTicketDialog({ order, onClose }: ThermalTicketDialogProps) {
  const totalsCheckboxId = useId();
  const [showTotalsOnTicket, setShowTotalsOnTicket] = useState(true);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(TICKET_TOTALS_STORAGE_KEY) === "false") {
        setShowTotalsOnTicket(false);
      }
    } catch {
      // Ignora error de storage
    }
  }, []);

  const handleToggleTotals = (checked: boolean) => {
    setShowTotalsOnTicket(checked);
    try {
      window.localStorage.setItem(TICKET_TOTALS_STORAGE_KEY, String(checked));
    } catch {
      // Ignora error de storage
    }
  };

  const orderPatties = order ? getOrderTotalPatties(order) : 0;

  return (
    <TicketShell
      open={Boolean(order)}
      onClose={onClose}
      title="Comanda"
      printLabel="Imprimir comanda"
      toolbar={
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2">
          <span className="text-sm font-bold tabular-nums text-ink">
            En plancha: {orderPatties} {orderPatties === 1 ? "medallón" : "medallones"}
          </span>
          <label
            htmlFor={totalsCheckboxId}
            className="inline-flex min-h-11 cursor-pointer select-none items-center gap-2 text-sm text-ink-soft"
          >
            <input
              id={totalsCheckboxId}
              type="checkbox"
              checked={showTotalsOnTicket}
              onChange={(e) => handleToggleTotals(e.target.checked)}
              className="h-5 w-5 accent-orange-deep"
            />
            Imprimir total de medallones
          </label>
        </div>
      }
      ticket={order && <TicketReceiptContent order={order} showTotals={showTotalsOnTicket} />}
    />
  );
}

/** Precuenta: el mismo ticket CON precios, solo las rondas vigentes. El total lo manda el servidor. */
export function PreBillTicketDialog({
  open,
  tableName,
  sessionCode,
  rounds,
  total,
  onClose,
}: {
  open: boolean;
  tableName: string;
  sessionCode: string;
  rounds: Order[];
  total: number;
  onClose: () => void;
}) {
  const items = rounds.filter((r) => r.status !== "cancelled").flatMap((r) => r.items);

  return (
    <TicketShell
      open={open}
      onClose={onClose}
      title="Precuenta"
      printLabel="Imprimir precuenta"
      ticket={
        <div className="mx-auto w-full max-w-[302px] bg-white p-4 font-mono text-xs text-black print:max-w-none print:p-0">
          <div className="border-b-2 border-dashed border-black pb-2.5 text-center">
            <p className="text-sm font-bold uppercase tracking-wider">BURGER MOOD</p>
            <p className="font-bold uppercase">PRECUENTA · NO ES FACTURA</p>
            <p className="mt-1.5 text-2xl font-extrabold uppercase">{tableName}</p>
            <p className="font-bold tabular-nums">{sessionCode}</p>
          </div>
          <ul className="space-y-1.5 border-b-2 border-dashed border-black py-3">
            {items.map((item, idx) => (
              <li key={`${item.productId}-${idx}`}>
                <div className="flex items-start justify-between gap-2 font-bold uppercase tabular-nums">
                  <span>
                    {item.quantity}x {item.name}
                    {item.patties > 0 && !item.combo_items?.length ? ` (${item.variantLabel})` : ""}
                  </span>
                  <span className="shrink-0">{formatARS(item.unitPrice * item.quantity)}</span>
                </div>
                {item.addons?.length ? <p className="pl-2">{formatAddonsLabel(item.addons)}</p> : null}
              </li>
            ))}
          </ul>
          <div className="flex justify-between pt-2.5 text-base font-extrabold tabular-nums">
            <span>TOTAL</span>
            <span>{formatARS(total)}</span>
          </div>
        </div>
      }
    />
  );
}
