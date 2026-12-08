"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  DollarSign,
  MapPin,
  MessageCircle,
  Package,
  Printer,
  Receipt,
  Store,
  TrendingUp,
  Truck,
} from "lucide-react";
import { formatComboSummary } from "@/lib/combos";
import { formatARS, formatTimeAR } from "@/lib/format";
import { SectionIndex } from "@/components/admin/SectionIndex";
import { openCashSummary } from "@/components/admin/cash-summary";
import { PAYMENT_LABELS, PaymentChip } from "@/components/admin/status";
import { calculateSuppliesSummary, mergeSuppliesSummaries } from "@/lib/supplies";
import { buildCustomerWhatsappUrl } from "@/lib/whatsapp";
import { wspClick } from "@/lib/wsp-send";
import type {
  CashClosure,
  CashClosureOrderDetail,
  CashClosureSuppliesSummary,
  Order,
  Product,
  TableSession,
} from "@/types/domain";

interface EarningsPanelProps {
  orders: Order[];
  products: Product[];
  closures: CashClosure[];
  sessions: TableSession[];
  onRequestCloseCash: () => void;
  onPrintOrder: (order: Order) => void;
}

function formatDateKeyAR(dateKey: string): string {
  const parts = dateKey.split("-");
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/** Medallones y quesos por tipo, más panes. Los cierres viejos solo traen el total y el cheddar. */
export function SuppliesBadgeStrip({ summary }: { summary: CashClosureSuppliesSummary }) {
  const cheeses = summary.cheeses_by_type?.length
    ? summary.cheeses_by_type
    : [{ name: "Cheddar", quantity: summary.total_cheddar_slices ?? 0 }];
  const entries = [
    { label: "Medallones", quantity: summary.total_patties, strong: true },
    ...(summary.patties_by_type ?? []).map((p) => ({ label: `Medallón ${p.name.toLowerCase()}`, quantity: p.quantity, strong: false })),
    ...cheeses.map((c) => ({ label: `Queso ${c.name.toLowerCase()}`, quantity: c.quantity, strong: false })),
    ...summary.breads.map((b) => ({ label: b.name, quantity: b.quantity, strong: false })),
  ];
  return (
    <ul className="flex flex-wrap gap-2 text-sm tabular-nums">
      {entries.map((e) => (
        <li
          key={e.label}
          className={`rounded-lg border bg-surface px-3 py-1.5 ${e.strong ? "border-ink" : "border-line"}`}
        >
          <span className="text-ink-soft">{e.label}: </span>
          <strong className="font-extrabold">{e.quantity}</strong>
        </li>
      ))}
    </ul>
  );
}

export function EarningsPanel({
  orders,
  products,
  closures,
  sessions,
  onRequestCloseCash,
  onPrintOrder,
}: EarningsPanelProps) {
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [expandedOrderKey, setExpandedOrderKey] = useState<string | null>(null);

  const ordersByCode = useMemo(
    () => new Map(orders.map((o) => [o.code.toUpperCase(), o])),
    [orders]
  );

  const cash = useMemo(() => openCashSummary(orders, sessions), [orders, sessions]);

  const uniqueDates = useMemo(() => {
    const set = new Set<string>();
    for (const c of closures) {
      set.add(c.date_key);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [closures]);

  const visibleClosures = useMemo(() => {
    if (selectedDate === "all") return closures;
    return closures.filter((c) => c.date_key === selectedDate);
  }, [closures, selectedDate]);

  const getClosureSupplies = (closure: CashClosure): CashClosureSuppliesSummary => {
    if (
      closure.supplies_summary &&
      typeof closure.supplies_summary.total_cheddar_slices === "number"
    ) {
      return closure.supplies_summary;
    }
    return calculateSuppliesSummary(closure.orders_detail, products);
  };

  const aggregatedPeriodSupplies = useMemo(
    () =>
      mergeSuppliesSummaries(
        visibleClosures.map((c) =>
          c.supplies_summary && typeof c.supplies_summary.total_cheddar_slices === "number"
            ? c.supplies_summary
            : calculateSuppliesSummary(c.orders_detail, products)
        )
      ),
    [visibleClosures, products]
  );

  const filteredTotal = visibleClosures.reduce((s, c) => s + c.total_amount, 0);

  const buildPrintableOrder = (
    ord: CashClosureOrderDetail,
    closureId: string
  ): Order => {
    const live = ordersByCode.get(ord.code.toUpperCase());
    if (live) return live;
    const computedSubtotal = ord.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    return {
      id: `${closureId}-${ord.code}`,
      code: ord.code,
      customer_name: ord.customer_name,
      customer_phone: ord.customer_phone ?? "",
      fulfillment_type: ord.fulfillment_type,
      delivery_zone_id: ord.delivery_zone_id ?? null,
      delivery_zone_name: ord.delivery_zone_name ?? null,
      address: ord.address ?? null,
      address_notes: ord.address_notes ?? null,
      payment_method: ord.payment_method,
      cash_tendered: ord.cash_tendered ?? null,
      items: ord.items,
      subtotal: ord.subtotal ?? computedSubtotal,
      delivery_fee: ord.delivery_fee ?? Math.max(0, ord.total - computedSubtotal),
      total: ord.total,
      status: "completed",
      whatsapp_message: "",
      wsp_confirmed: true,
      closure_id: closureId,
      created_at: ord.created_at,
      updated_at: ord.created_at,
    };
  };

  return (
    <section className="space-y-5 pl-5 lg:pl-48">
      <SectionIndex
        ariaLabel="Secciones de ganancias"
        items={[
          { id: "gan-caja", label: "Caja del turno actual" },
          { id: "gan-historial", label: "Ganancias por fecha" },
          ...visibleClosures.map((c) => ({
            id: `gan-cierre-${c.id}`,
            label: `${formatDateKeyAR(c.date_key)} · ${formatTimeAR(c.closed_at)} hs`,
          })),
        ]}
      />
      {/* Caja abierta actual (Entregados sin cerrar) */}
      <div id="gan-caja" className="rounded-lg border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
              <DollarSign className="h-4 w-4 text-orange-deep" />
              Caja del turno actual
            </h2>
            <p className="mt-0.5 text-xs text-ink-soft">
              Pedidos entregados y mesas cobradas desde el último cierre de caja.
            </p>
          </div>

          <button
            type="button"
            disabled={cash.count === 0}
            onClick={onRequestCloseCash}
            className="rounded-lg bg-orange px-4 py-2 text-xs font-extrabold text-ink transition hover:bg-orange-hover disabled:cursor-not-allowed disabled:opacity-45 tabular-nums min-h-11"
          >
            Cerrar caja ({formatARS(cash.total)})
          </button>
        </div>

        <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Acumulado", formatARS(cash.total)],
            ["Pedidos entregados", cash.openOrders.length],
            ["Mesas cobradas", cash.paidTables.length],
            ...(["cash", "transfer", "card"] as const).map((m) => [PAYMENT_LABELS[m], formatARS(cash.byMethod[m])]),
          ].map(([label, value]) => (
            <div key={String(label)} className="bg-surface px-4 py-3">
              <dt className="text-xs font-semibold text-ink-soft">{label}</dt>
              <dd className="mt-1 text-lg font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {cash.openTables.length > 0 && (
          <p className="mood-note m-3">
            Mesas abiertas que no entran en el cierre: {cash.openTables.map((t) => t.table_name).join(", ")}.
          </p>
        )}
      </div>

      {/* Historial de cierres por fecha */}
      <div id="gan-historial" className="rounded-lg border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
              <TrendingUp className="h-5 w-5 text-orange-deep" />
              Ganancias por fecha e insumos vendidos
            </h2>
            <p className="mt-0.5 text-xs text-ink-soft tabular-nums">
              Total en historial mostrado: {formatARS(filteredTotal)} ({visibleClosures.length}{" "}
              {visibleClosures.length === 1 ? "cierre" : "cierres"})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-orange-deep" />
            <select
              aria-label="Filtrar ganancias por fecha"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-xl border border-line-strong bg-white px-3 py-2 text-xs font-bold text-ink focus:border-line-strong min-h-11 "
            >
              <option value="all">Todas las fechas</option>
              {uniqueDates.map((d) => (
                <option key={d} value={d}>
                  {formatDateKeyAR(d)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {visibleClosures.length > 1 && (
          <div className="mt-4 rounded-xl border border-line-strong bg-paper p-3.5">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-orange-deep">
              <Package className="h-3.5 w-3.5" />
              Insumos vendidos en{" "}
              {selectedDate === "all" ? "todo el historial" : formatDateKeyAR(selectedDate)}
            </p>
            <SuppliesBadgeStrip summary={aggregatedPeriodSupplies} />
          </div>
        )}

        {visibleClosures.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-line bg-paper p-6 text-center text-xs text-ink-soft">
            Todavía no hay cierres de caja registrados. Cuando entregues pedidos y presiones{" "}
            <strong className="text-ink">Cerrar caja</strong>, aparecerá aquí el detalle por
            fecha, productos vendidos y conteo de panes, medallones y fetas de cheddar.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {visibleClosures.map((closure) => {
              const supplies = getClosureSupplies(closure);
              return (
                <article
                  key={closure.id}
                  id={`gan-cierre-${closure.id}`}
                  className="rounded-xl border border-line bg-paper p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-extrabold text-orange-deep">
                          {formatDateKeyAR(closure.date_key)}
                        </span>
                        <span className="text-xs text-ink-soft tabular-nums">
                          Cerrado {formatTimeAR(closure.closed_at)} hs
                        </span>
                        <span className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-xs text-ink-soft">
                          {closure.id}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-soft tabular-nums">
                        {closure.orders_count - (closure.table_sessions_count ?? 0)} pedido(s) ·{" "}
                        {closure.table_sessions_count ?? 0} mesa(s) · Efectivo{" "}
                        {formatARS(closure.cash_amount)} · Transferencia{" "}
                        {formatARS(closure.transfer_amount)} · Tarjeta / QR{" "}
                        {formatARS(closure.card_amount ?? 0)} · Envíos{" "}
                        {formatARS(closure.delivery_fees_total)}
                      </p>
                    </div>

                    <p className="text-xl font-extrabold text-orange-deep tabular-nums">
                      {formatARS(closure.total_amount)}
                    </p>
                  </div>

                  {/* Conteo de panes, medallones y fetas de cheddar */}
                  <div className="mt-3">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-soft">
                      <Package className="h-3.5 w-3.5 text-orange-deep" />
                      Insumos vendidos en el cierre
                    </p>
                    <SuppliesBadgeStrip summary={supplies} />
                  </div>

                  {/* Detalle de lo vendido */}
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-soft">
                      Detalle de lo vendido
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {closure.items_summary.map((item, idx) => (
                        <div
                          key={`${item.name}-${item.variantLabel}-${idx}`}
                          className="flex items-center justify-between rounded-lg border border-line bg-surface px-3 py-2 text-xs"
                        >
                          <span className="font-bold text-ink tabular-nums">
                            {item.quantity}x {item.name}{" "}
                            <span className="text-orange-deep">({item.variantLabel})</span>
                          </span>
                          <span className="font-bold text-orange-deep tabular-nums">
                            {formatARS(item.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Desplegable con los pedidos incluidos */}
                  <details className="mt-3 rounded-lg border border-line bg-surface px-3 py-2">
                    <summary className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-ink-soft hover:text-ink min-h-11">
                      <Receipt className="h-3.5 w-3.5 text-orange-deep" />
                      Ver {closure.orders_detail.length} pedidos y mesas de este cierre
                    </summary>

                    <div className="mt-2.5 space-y-2 border-t border-line pt-2.5">
                      {closure.orders_detail.map((ord) => {
                        if (ord.table_session_code) return <TableDetail key={ord.code} detail={ord} />;
                        const rowKey = `${closure.id}__${ord.code}`;
                        const isExpanded = expandedOrderKey === rowKey;
                        const fullOrder = buildPrintableOrder(ord, closure.id);
                        const hasPhone = Boolean(fullOrder.customer_phone.trim());
                        const cashChange =
                          fullOrder.payment_method === "cash" &&
                          fullOrder.cash_tendered &&
                          fullOrder.cash_tendered > fullOrder.total
                            ? fullOrder.cash_tendered - fullOrder.total
                            : 0;

                        return (
                          <div
                            key={ord.code}
                            className="rounded-xl border border-line bg-paper transition"
                          >
                            <button
                              type="button"
                              onClick={() => setExpandedOrderKey(isExpanded ? null : rowKey)}
                              className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-left text-xs hover:bg-surface min-h-11"
                            >
                              <span className="flex flex-wrap items-center gap-2 text-ink-soft">
                                <strong className="font-mono text-orange-deep">#{ord.code}</strong>
                                <span className="font-bold text-ink">{ord.customer_name}</span>
                                <span className="inline-flex items-center gap-1 rounded border border-line bg-surface px-1.5 py-0.5 text-xs font-semibold">
                                  {fullOrder.fulfillment_type === "delivery" ? (
                                    <>
                                      <Truck className="h-3 w-3 text-orange-deep" />
                                      Delivery
                                      {fullOrder.delivery_zone_name
                                        ? ` · ${fullOrder.delivery_zone_name}`
                                        : ""}
                                    </>
                                  ) : (
                                    <>
                                      <Store className="h-3 w-3 text-orange-deep" />
                                      Retiro
                                    </>
                                  )}
                                </span>
                                <PaymentChip method={ord.payment_method} />
                                <span className="tabular-nums">
                                  · {formatTimeAR(ord.created_at)} hs
                                </span>
                              </span>

                              <span className="inline-flex items-center gap-2 font-bold text-ink tabular-nums">
                                <span className="text-orange-deep">{formatARS(ord.total)}</span>
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4 text-orange-deep" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-ink-soft" />
                                )}
                              </span>
                            </button>

                            {isExpanded && (
                              <div className="space-y-3 border-t border-line px-3.5 py-3 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-bold text-ink">
                                      Cliente: {fullOrder.customer_name}
                                    </span>
                                    {hasPhone ? (
                                      <>
                                        <span className="text-ink-soft tabular-nums">
                                          · Tel: {fullOrder.customer_phone}
                                        </span>
                                        <a
                                          href={buildCustomerWhatsappUrl(fullOrder)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => wspClick(e, buildCustomerWhatsappUrl(fullOrder), fullOrder.customer_name)}
                                          className="inline-flex items-center gap-1 rounded border border-done bg-done-tint px-2 py-0.5 text-xs font-bold text-done hover:bg-done-tint min-h-11"
                                        >
                                          <MessageCircle className="h-3 w-3" />
                                          WSP
                                        </a>
                                      </>
                                    ) : (
                                      <span className="text-ink-soft">
                                        · Mostrador (sin tel.)
                                      </span>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => onPrintOrder(fullOrder)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-orange-tint px-2.5 py-1 text-xs font-bold text-ink hover:bg-orange-tint min-h-11"
                                  >
                                    <Printer className="h-3.5 w-3.5 text-orange-deep" />
                                    Ver / Imprimir Comanda
                                  </button>
                                </div>

                                {fullOrder.fulfillment_type === "delivery" ? (
                                  <div className="flex items-start gap-2 rounded-lg border border-line-strong bg-orange-tint px-2.5 py-2 text-xs">
                                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-deep" />
                                    <div>
                                      <p className="font-bold text-ink">
                                        {fullOrder.delivery_zone_name
                                          ? `${fullOrder.delivery_zone_name} — `
                                          : ""}
                                        {fullOrder.address || "No especificada"}
                                      </p>
                                      {fullOrder.address_notes && (
                                        <p className="text-xs text-ink-soft">
                                          Ref: {fullOrder.address_notes}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <p className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-ink-soft">
                                    Modalidad: Retira en local / mostrador
                                  </p>
                                )}

                                <ul className="space-y-1.5 rounded-lg border border-line bg-surface p-2.5">
                                  {fullOrder.items.map((item, idx) => (
                                    <li key={`${item.productId}-${idx}`}>
                                      <div className="flex items-baseline justify-between gap-2 font-bold text-ink tabular-nums">
                                        <span>
                                          {item.quantity}x {item.name}{" "}
                                          {item.patties > 0 && (
                                            <span className="text-orange-deep">
                                              ({item.variantLabel})
                                            </span>
                                          )}
                                          {item.bread ? (
                                            <span className="font-normal text-ink-soft">
                                              {" "}
                                              · {item.bread}
                                            </span>
                                          ) : null}
                                        </span>
                                        <span className="tabular-nums text-orange-deep">
                                          {formatARS(item.unitPrice * item.quantity)}
                                        </span>
                                      </div>
                                      {item.combo_items?.length ? (
                                        <p className="mt-0.5 text-xs text-ink-soft tabular-nums">
                                          Incluye:{" "}
                                          {formatComboSummary(
                                            item.combo_items,
                                            item.quantity,
                                            products
                                          )}
                                        </p>
                                      ) : null}
                                      {item.comment.trim() && (
                                        <p className="mt-1 rounded border border-warn bg-warn-tint px-2 py-0.5 text-xs font-semibold text-warn">
                                          Comentario: {item.comment.trim()}
                                        </p>
                                      )}
                                    </li>
                                  ))}
                                </ul>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-xs tabular-nums">
                                  <span className="text-ink-soft">
                                    Subtotal {formatARS(fullOrder.subtotal)}
                                    {fullOrder.fulfillment_type === "delivery"
                                      ? ` · Envío ${formatARS(fullOrder.delivery_fee)}`
                                      : ""}{" "}
                                    · Pago:{" "}
                                    <strong className="text-ink">
                                      {cashChange > 0 && fullOrder.cash_tendered
                                        ? `Efectivo (abonó ${formatARS(fullOrder.cash_tendered)} · Vuelto ${formatARS(cashChange)})`
                                        : PAYMENT_LABELS[fullOrder.payment_method]}
                                    </strong>
                                  </span>
                                  <span className="text-sm font-extrabold text-orange-deep">
                                    Total: {formatARS(fullOrder.total)}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/** Una cuenta de mesa en un cierre: todas sus rondas como un solo detalle, con sus pagos. */
function TableDetail({ detail }: { detail: CashClosureOrderDetail }) {
  return (
    <details className="rounded-xl border border-line bg-paper px-3 py-1">
      <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2 text-sm">
        <strong className="font-mono text-orange-deep">{detail.table_session_code}</strong>
        <span className="font-bold">{detail.customer_name}</span>
        {(detail.payments ?? []).map((payment, idx) => (
          <PaymentChip key={idx} method={payment.method}>
            <span className="tabular-nums">{formatARS(payment.amount)}</span>
          </PaymentChip>
        ))}
        <span className="text-xs text-ink-soft tabular-nums">· {formatTimeAR(detail.created_at)} hs</span>
        <span className="ml-auto font-extrabold tabular-nums">{formatARS(detail.total)}</span>
      </summary>
      <ul className="space-y-1.5 border-t border-line py-2 text-sm">
        {detail.items.map((item, idx) => (
          <li key={`${item.productId}-${idx}`}>
            <div className="flex justify-between gap-2 tabular-nums">
              <span className="font-semibold">
                {item.quantity}x {item.name}
                {item.patties > 0 ? ` (${item.variantLabel})` : ""}
              </span>
              <span>{formatARS(item.unitPrice * item.quantity)}</span>
            </div>
            {item.comment.trim() && <p className="mood-note mt-1 px-2.5 py-1">{item.comment.trim()}</p>}
          </li>
        ))}
      </ul>
    </details>
  );
}
