"use client";

import React, { useEffect, useState } from "react";
import { Check, Loader2, Plus, Printer, Receipt, Trash2, TriangleAlert, Wallet } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import { cartTotal, CartLines, ProductPad, toRequestItems, usePanelCart } from "@/components/admin/order-cart";
import { panelFetch } from "@/components/admin/panel-api";
import { PAYMENT_LABELS, PAYMENT_METHODS, StateChip } from "@/components/admin/status";
import { PreBillTicketDialog, ThermalTicketDialog } from "@/components/admin/ThermalTicketDialog";
import { formatARS, formatTimeAR, minutesAgo } from "@/lib/format";
import type { TableSessionDetail } from "@/lib/tables";
import type { Order, PaymentMethod, Product, StoreSettings, TablePayment } from "@/types/domain";

type Action = (
  body: Record<string, unknown>,
  after?: () => void
) => Promise<boolean>;

interface TableSessionSheetProps {
  sessionId: string | null;
  detail: TableSessionDetail | null;
  /** Mesas libres a las que se puede pasar la cuenta. */
  freeTables: Array<{ id: string; name: string }>;
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  /** Vuelve a pedir la cuenta y el estado del panel después de una acción. */
  onChanged: () => Promise<void>;
  onUnauthorized: () => void;
}

export function TableSessionSheet({
  sessionId,
  detail,
  freeTables,
  products,
  settings,
  onClose,
  onChanged,
  onUnauthorized,
}: TableSessionSheetProps) {
  const [view, setView] = useState<"round" | "pay" | "move" | "bill" | null>(null);
  const [ticket, setTicket] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  useEffect(() => {
    setView(null);
    setTicket(null);
    setError(null);
    setConfirm(null);
  }, [sessionId]);

  const session = detail?.session;
  const rounds = detail?.rounds ?? [];
  const live = rounds.filter((r) => r.status !== "cancelled");
  const total = detail?.total ?? 0;
  const pending = detail?.pending_rounds ?? 0;
  const active = session?.status === "open" || session?.status === "bill_requested";

  const act: Action = async (body, after) => {
    if (!sessionId) return false;
    setBusy(true);
    setError(null);
    try {
      await panelFetch(`/api/tables/${sessionId}`, { method: "POST", body, onUnauthorized });
      after?.();
      await onChanged();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar la mesa.");
      await onChanged();
      return false;
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const errorBox = error && (
    <p role="alert" className="mood-error">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      {error}
    </p>
  );

  return (
    <>
      <Sheet
        open={Boolean(sessionId)}
        onClose={onClose}
        title={session?.table_name ?? "Mesa"}
        closeLabel="Cerrar mesa"
      >
        {!detail || !session ? (
          <div className="space-y-3 p-4" aria-busy="true">
            <div className="h-6 w-1/2 rounded-lg bg-sunken" />
            <div className="h-24 rounded-xl bg-sunken" />
            <p className="text-sm text-ink-soft">Cargando la cuenta…</p>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                <StateChip state={session.status === "bill_requested" ? "bill" : "busy"} />
                <span className="font-mono font-bold text-ink">{session.code}</span>
                <span className="tabular-nums">
                  {session.guests} {session.guests === 1 ? "persona" : "personas"} · abrió {formatTimeAR(session.opened_at)}
                  {session.opened_by_name ? ` · ${session.opened_by_name}` : ""}
                </span>
              </div>
              {errorBox}
              {rounds.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line-strong p-5 text-center text-sm text-ink-soft">
                  Todavía no cargaste nada en esta mesa.
                </p>
              ) : (
                <ul className="space-y-2">
                  {rounds.map((round) => (
                    <RoundRow
                      key={round.id}
                      round={round}
                      busy={busy}
                      editable={active}
                      confirming={confirm === round.code}
                      onServe={() => void act({ action: "serve_round", code: round.code })}
                      onAskCancel={() => setConfirm(round.code)}
                      onKeep={() => setConfirm(null)}
                      onCancel={() => void act({ action: "cancel_round", code: round.code })}
                      onPrint={() => setTicket(round)}
                    />
                  ))}
                </ul>
              )}
              {active && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {live.length > 0 && (
                    <button type="button" onClick={() => setView("bill")} className="mood-btn-2">
                      <Printer className="h-4 w-4" />
                      Precuenta
                    </button>
                  )}
                  {live.length > 0 && session.status === "open" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void act({ action: "request_bill" })}
                      className="mood-btn-2"
                    >
                      <Receipt className="h-4 w-4" />
                      Pidió la cuenta
                    </button>
                  )}
                  <button type="button" onClick={() => setView("move")} className="mood-btn-2">
                    Cambiar de mesa
                  </button>
                  {live.length === 0 &&
                    (confirm === "release" ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void act({ action: "cancel" }, onClose)}
                          className="mood-btn-2 border-danger bg-danger text-white hover:bg-danger"
                        >
                          Sí, liberar la mesa
                        </button>
                        <button type="button" onClick={() => setConfirm(null)} className="mood-btn-2">
                          No
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setConfirm("release")} className="mood-btn-2 text-danger">
                        Liberar mesa
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-line p-3">
              <p className="flex items-baseline justify-between text-lg font-bold">
                Total
                <span className="text-2xl font-extrabold tabular-nums">{formatARS(total)}</span>
              </p>
              {active && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setView("round")}
                    className={session.status === "bill_requested" ? "mood-btn-2 min-h-12" : "mood-btn flex-1"}
                  >
                    <Plus className="h-5 w-5" />
                    Cargar ronda
                  </button>
                  {live.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setView("pay")}
                      className={session.status === "bill_requested" ? "mood-btn flex-1" : "mood-btn-2 min-h-12"}
                    >
                      <Wallet className="h-5 w-5" />
                      Cobrar
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </Sheet>

      <RoundComposer
        open={view === "round"}
        tableName={session?.table_name ?? ""}
        products={products}
        settings={settings}
        onClose={() => setView(null)}
        onSend={async (items) => {
          if (!sessionId) return;
          await panelFetch(`/api/tables/${sessionId}`, {
            method: "POST",
            body: { action: "add_round", items },
            onUnauthorized,
          });
          setView(null);
          await onChanged();
        }}
      />

      <TablePaymentDialog
        open={view === "pay"}
        tableName={session?.table_name ?? ""}
        total={total}
        pending={pending}
        busy={busy}
        errorBox={errorBox}
        onClose={() => setView(null)}
        onServeAll={async () => {
          for (const round of rounds.filter((r) => r.status === "preparing")) {
            if (!(await act({ action: "serve_round", code: round.code }))) break;
          }
        }}
        onPay={(payments) =>
          void act({ action: "close", payments }, () => {
            setView(null);
            onClose();
          })
        }
      />

      <MoveTableDialog
        open={view === "move"}
        freeTables={freeTables}
        busy={busy}
        errorBox={errorBox}
        onClose={() => setView(null)}
        onMove={(tableId) => void act({ action: "move", table_id: tableId }, () => setView(null))}
      />

      <PreBillTicketDialog
        open={view === "bill"}
        tableName={session?.table_name ?? ""}
        sessionCode={session?.code ?? ""}
        rounds={rounds}
        total={total}
        onClose={() => setView(null)}
      />
      <ThermalTicketDialog order={ticket} onClose={() => setTicket(null)} />
    </>
  );
}

function RoundRow({
  round,
  busy,
  editable,
  confirming,
  onServe,
  onAskCancel,
  onKeep,
  onCancel,
  onPrint,
}: {
  round: Order;
  busy: boolean;
  editable: boolean;
  confirming: boolean;
  onServe: () => void;
  onAskCancel: () => void;
  onKeep: () => void;
  onCancel: () => void;
  onPrint: () => void;
}) {
  const voided = round.status === "cancelled";
  const cooking = round.status === "preparing";

  return (
    <li className={`rounded-xl border p-3 ${cooking ? "border-orange-deep bg-surface" : "border-line bg-surface"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base font-bold">
          Ronda {round.round_number}
          {round.waiter_name ? <span className="font-normal text-ink-muted"> · {round.waiter_name}</span> : null}
        </p>
        <div className="flex items-center gap-2">
          <span className="text-xs tabular-nums text-ink-muted">{minutesAgo(round.created_at)}</span>
          <StateChip state={voided ? "voided" : cooking ? "kitchen" : "served"} />
        </div>
      </div>
      <ul className={`mt-1.5 space-y-1 text-sm ${voided ? "text-ink-muted line-through" : "text-ink"}`}>
        {round.items.map((item, idx) => (
          <li key={`${item.productId}-${idx}`}>
            <div className="flex justify-between gap-2 tabular-nums">
              <span className="font-semibold">
                {item.quantity}x {item.name}
                {item.patties > 0 && !item.combo_items?.length ? ` (${item.variantLabel})` : ""}
              </span>
              <span className="shrink-0">{formatARS(item.unitPrice * item.quantity)}</span>
            </div>
            {item.comment.trim() && <p className="mood-note mt-1 px-2.5 py-1">{item.comment.trim()}</p>}
          </li>
        ))}
      </ul>
      {!voided && (
        <div className="mt-2 flex flex-wrap gap-2">
          {confirming ? (
            <>
              <p className="w-full text-sm font-semibold text-danger">¿Anular la ronda? Deja de sumar a la cuenta.</p>
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="mood-btn-2 border-danger bg-danger text-white hover:bg-danger"
              >
                Sí, anular
              </button>
              <button type="button" onClick={onKeep} className="mood-btn-2">
                No, dejarla
              </button>
            </>
          ) : (
            <>
              {cooking && editable && (
                <button type="button" disabled={busy} onClick={onServe} className="mood-btn-2">
                  <Check className="h-4 w-4" />
                  Marcar servida
                </button>
              )}
              <button type="button" onClick={onPrint} className="mood-btn-2">
                <Printer className="h-4 w-4" />
                Comanda
              </button>
              {editable && (
                <button type="button" onClick={onAskCancel} className="mood-btn-2 ml-auto text-danger">
                  <Trash2 className="h-4 w-4" />
                  Anular
                </button>
              )}
            </>
          )}
        </div>
      )}
    </li>
  );
}

/** Carga de una ronda. Lo que se elige queda guardado hasta enviarlo o vaciarlo. */
function RoundComposer({
  open,
  tableName,
  products,
  settings,
  onClose,
  onSend,
}: {
  open: boolean;
  tableName: string;
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onSend: (items: ReturnType<typeof toRequestItems>) => Promise<void>;
}) {
  const cart = usePanelCart();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const count = cart.lines.reduce((s, l) => s + l.quantity, 0);

  useEffect(() => {
    if (!open) {
      cart.reset();
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      await onSend(toRequestItems(cart.lines));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar la ronda.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={`Ronda · ${tableName}`} closeLabel="Cerrar carga de ronda" wide>
      {open && (
        <>
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1.2fr,1fr]">
            <ProductPad products={products} categories={settings.categories ?? []} onAdd={cart.add} />
            <div>
              <CartLines
                cart={cart}
                products={products}
                categories={settings.categories ?? []}
                addons={settings.addons ?? []}
                emptyText="Tocá un producto para sumarlo a la ronda."
              />
            </div>
          </div>
          <div className="space-y-2 border-t border-line p-3">
            {error && (
              <p role="alert" className="mood-error">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}
            <button
              type="button"
              disabled={sending || count === 0}
              onClick={() => void send()}
              className="mood-btn w-full tabular-nums"
            >
              {sending && <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />}
              {sending
                ? "Enviando…"
                : count === 0
                  ? "Enviar a cocina"
                  : `Enviar a cocina · ${formatARS(cartTotal(cart.lines, settings.addons ?? []))}`}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

/** Cobro con uno o más pagos. «Cobrar» solo se habilita si la suma es exacta. */
function TablePaymentDialog({
  open,
  tableName,
  total,
  pending,
  busy,
  errorBox,
  onClose,
  onServeAll,
  onPay,
}: {
  open: boolean;
  tableName: string;
  total: number;
  pending: number;
  busy: boolean;
  errorBox: React.ReactNode;
  onClose: () => void;
  onServeAll: () => Promise<void>;
  onPay: (payments: TablePayment[]) => void;
}) {
  const [rows, setRows] = useState<Array<{ method: PaymentMethod; amount: string }>>([]);

  // Solo al abrir: el polling no pisa lo que se está escribiendo
  useEffect(() => {
    if (open) setRows([{ method: "cash", amount: String(total) }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const amountOf = (value: string) => Number(value.replace(/\D/g, "")) || 0;
  const paid = rows.reduce((s, r) => s + amountOf(r.amount), 0);
  const diff = total - paid;
  const payments = rows.map((r) => ({ method: r.method, amount: amountOf(r.amount) })).filter((p) => p.amount > 0);
  const update = (index: number, patch: Partial<(typeof rows)[number]>) =>
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  return (
    <Sheet open={open} onClose={onClose} title={`Cobrar · ${tableName}`} closeLabel="Cerrar cobro">
      {open && (
        <>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            <p className="flex items-baseline justify-between text-lg font-bold">
              Total de la mesa <span className="text-2xl font-extrabold tabular-nums">{formatARS(total)}</span>
            </p>
            {pending > 0 && (
              <div className="mood-note space-y-2">
                <p>
                  {pending === 1 ? "Hay 1 ronda en cocina." : `Hay ${pending} rondas en cocina.`} Para cobrar tienen que
                  estar servidas.
                </p>
                <button type="button" disabled={busy} onClick={() => void onServeAll()} className="mood-btn-2">
                  <Check className="h-4 w-4" />
                  Marcar {pending === 1 ? "servida" : "servidas"}
                </button>
              </div>
            )}
            {rows.map((row, index) => (
              <fieldset key={index} className="space-y-2 rounded-xl border border-line bg-surface p-3">
                <legend className="sr-only">Pago {index + 1}</legend>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      aria-pressed={row.method === method}
                      onClick={() => update(index, { method })}
                      className={`min-h-11 rounded-full border px-3.5 text-sm font-bold ${
                        row.method === method
                          ? "border-ink bg-ink text-surface"
                          : "border-line-strong bg-surface text-ink hover:bg-sunken"
                      }`}
                    >
                      {PAYMENT_LABELS[method]}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    inputMode="numeric"
                    aria-label={`Monto del pago ${index + 1}`}
                    value={row.amount}
                    onChange={(e) => update(index, { amount: e.target.value })}
                    className="mood-field tabular-nums"
                  />
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                      aria-label={`Quitar el pago ${index + 1}`}
                      className="mood-icon-btn"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </fieldset>
            ))}
            <button
              type="button"
              onClick={() =>
                setRows((prev) => [...prev, { method: "transfer", amount: diff > 0 ? String(diff) : "" }])
              }
              className="mood-link"
            >
              <Plus className="h-4 w-4" />
              Sumar otro medio de pago
            </button>
            {errorBox}
          </div>
          <div className="space-y-2 border-t border-line p-3">
            <p
              role="status"
              className={`text-center text-base font-extrabold tabular-nums ${diff === 0 ? "text-done" : "text-danger"}`}
            >
              {diff === 0 ? "El pago suma justo" : diff > 0 ? `Falta ${formatARS(diff)}` : `Sobra ${formatARS(-diff)}`}
            </p>
            <button
              type="button"
              disabled={busy || diff !== 0 || pending > 0 || payments.length === 0}
              onClick={() => onPay(payments)}
              className="mood-btn w-full tabular-nums"
            >
              {busy && <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />}
              Cobrar {formatARS(total)}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

function MoveTableDialog({
  open,
  freeTables,
  busy,
  errorBox,
  onClose,
  onMove,
}: {
  open: boolean;
  freeTables: Array<{ id: string; name: string }>;
  busy: boolean;
  errorBox: React.ReactNode;
  onClose: () => void;
  onMove: (tableId: string) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Cambiar de mesa" closeLabel="Cerrar cambio de mesa">
      {open && (
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {errorBox}
          {freeTables.length === 0 ? (
            <p className="text-sm text-ink-soft">No hay mesas libres para pasar la cuenta.</p>
          ) : (
            <>
              <p className="text-sm text-ink-soft">Elegí la mesa libre. La cuenta conserva su código.</p>
              <div className="grid grid-cols-2 gap-2">
                {freeTables.map((table) => (
                  <button
                    key={table.id}
                    type="button"
                    disabled={busy}
                    onClick={() => onMove(table.id)}
                    className="mood-btn-2 min-h-12"
                  >
                    {table.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

export function OpenTableDialog({
  table,
  onClose,
  onOpened,
  onUnauthorized,
}: {
  table: { id: string; name: string; capacity: number } | null;
  onClose: () => void;
  onOpened: (sessionId: string) => void;
  onUnauthorized: () => void;
}) {
  const [guests, setGuests] = useState(2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setGuests(Math.min(2, table?.capacity || 2));
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table?.id]);

  const open = async () => {
    if (!table) return;
    setBusy(true);
    setError(null);
    try {
      const data = await panelFetch<{ session: { id: string } }>("/api/tables", {
        method: "POST",
        body: { table_id: table.id, guests },
        onUnauthorized,
      });
      onOpened(data.session.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo abrir la mesa.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={Boolean(table)} onClose={onClose} title={table?.name ?? "Mesa"} closeLabel="Cerrar">
      {table && (
        <>
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-base font-bold">¿Cuántas personas?</span>
              <Stepper label="personas" value={guests} min={1} max={40} onChange={setGuests} />
            </div>
            {error && (
              <p role="alert" className="mood-error">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}
          </div>
          <div className="border-t border-line p-3">
            <button type="button" disabled={busy} onClick={() => void open()} className="mood-btn w-full">
              {busy && <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />}
              Abrir la mesa
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
