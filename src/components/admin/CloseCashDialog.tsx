"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import type { OpenCashSummary } from "@/components/admin/cash-summary";
import { SuppliesBadgeStrip } from "@/components/admin/EarningsPanel";
import { panelFetch } from "@/components/admin/panel-api";
import { PAYMENT_LABELS, PAYMENT_METHODS } from "@/components/admin/status";
import { formatARS } from "@/lib/format";
import { buildItemsSummaryFromOrders, calculateSuppliesSummary } from "@/lib/supplies";
import type { Product } from "@/types/domain";

export function CloseCashDialog({
  open,
  cash,
  inFlight,
  products,
  onClose,
  onClosed,
  onUnauthorized,
}: {
  open: boolean;
  cash: OpenCashSummary;
  inFlight: { preparing: number; delivering: number; readyPickup: number };
  products: Product[];
  onClose: () => void;
  onClosed: () => void;
  onUnauthorized: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) setErrorMsg(null);
  }, [open]);

  const supplies = useMemo(() => calculateSuppliesSummary(cash.sold, products), [cash.sold, products]);
  const items = useMemo(() => buildItemsSummaryFromOrders(cash.sold), [cash.sold]);

  const pending = [
    inFlight.readyPickup > 0 ? `${inFlight.readyPickup} por entregar en local` : null,
    inFlight.delivering > 0 ? `${inFlight.delivering} en reparto` : null,
    inFlight.preparing > 0 ? `${inFlight.preparing} en preparación` : null,
    cash.openTables.length > 0
      ? `${cash.openTables.length === 1 ? "mesa abierta" : "mesas abiertas"}: ${cash.openTables
          .map((s) => s.table_name)
          .join(", ")}`
      : null,
  ].filter(Boolean);

  const confirm = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await panelFetch("/api/cash-closures", { method: "POST", onUnauthorized });
      onClosed();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error al cerrar la caja.");
    } finally {
      setSubmitting(false);
    }
  };

  const row = (label: string, value: number) => (
    <div key={label} className="flex justify-between gap-3">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="font-bold tabular-nums">{formatARS(value)}</dd>
    </div>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Cerrar caja" closeLabel="Cerrar confirmación de caja">
      {open && (
        <>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 text-sm">
            <p className="text-ink-soft tabular-nums">
              Se guardan en Ganancias {cash.openOrders.length}{" "}
              {cash.openOrders.length === 1 ? "pedido entregado" : "pedidos entregados"} y {cash.paidTables.length}{" "}
              {cash.paidTables.length === 1 ? "mesa cobrada" : "mesas cobradas"}.
            </p>

            {pending.length > 0 && (
              <div className="mood-note flex items-start gap-2">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <p>Todavía no entran en este cierre: {pending.join(" · ")}.</p>
              </div>
            )}

            <dl className="space-y-1.5 rounded-xl border border-line bg-surface p-3">
              {PAYMENT_METHODS.map((m) => row(PAYMENT_LABELS[m], cash.byMethod[m]))}
              {row("Envíos incluidos", cash.deliveryFees)}
              <div className="flex justify-between gap-3 border-t border-line pt-2 text-lg font-extrabold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatARS(cash.total)}</dd>
              </div>
            </dl>

            <section>
              <h3 className="mb-2 text-base font-bold">Insumos vendidos</h3>
              <SuppliesBadgeStrip summary={supplies} />
            </section>

            {items.length > 0 && (
              <section>
                <h3 className="mb-2 text-base font-bold">Detalle de lo vendido</h3>
                <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                  {items.map((item) => (
                    <li key={`${item.name}-${item.variantLabel}`} className="flex justify-between gap-3 px-3 py-2 tabular-nums">
                      <span className="font-semibold">
                        {item.quantity}x {item.name} ({item.variantLabel})
                      </span>
                      <span className="shrink-0 font-bold">{formatARS(item.revenue)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {errorMsg && (
              <p role="alert" className="mood-error">
                {errorMsg}
              </p>
            )}
          </div>
          <div className="flex gap-2 border-t border-line p-3">
            <button type="button" onClick={onClose} className="mood-btn-2 min-h-12">
              Cancelar
            </button>
            <button
              type="button"
              disabled={submitting || cash.count === 0}
              onClick={() => void confirm()}
              className="mood-btn flex-1"
            >
              {submitting && <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />}
              {submitting ? "Cerrando…" : "Cerrar caja y guardar"}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
