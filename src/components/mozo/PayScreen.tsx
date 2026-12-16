"use client";

import React, { useState } from "react";
import { Check, Loader2, Plus, Trash2, Wallet } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { panelFetch } from "@/components/admin/panel-api";
import { PAYMENT_LABELS, PAYMENT_METHODS } from "@/components/admin/status";
import { formatARS } from "@/lib/format";
import type { TableSessionDetail } from "@/lib/tables";
import type { PaymentMethod, TablePayment } from "@/types/domain";
import { BillList } from "./BillList";
import { BottomBar, ErrorNote, ScreenHeader } from "./mozo-ui";

const amountOf = (value: string) => Number(value.replace(/\D/g, "")) || 0;

/**
 * Cobro. El caso común es un toque: elegir el medio carga el total entero. «Dividir el pago» suma
 * líneas; «Cobrar» se habilita solo si la suma da exacto (lo vuelve a validar el servidor).
 */
export function PayScreen({
  sessionId,
  detail,
  offline,
  onBack,
  onChanged,
  onPaid,
  onUnauthorized,
}: {
  sessionId: string;
  detail: TableSessionDetail | undefined;
  offline: boolean;
  onBack: () => void;
  onChanged: () => Promise<void>;
  onPaid: (message: string) => void;
  onUnauthorized: () => void;
}) {
  // Efectivo viene elegido: lo más común es pagar con un solo medio y cobrar con un toque.
  const [method, setMethod] = useState<PaymentMethod | null>("cash");
  const [split, setSplit] = useState<Array<{ method: PaymentMethod; amount: string }> | null>(null);
  const [received, setReceived] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState<"serve" | "pay" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const session = detail?.session;
  const title = session ? `Cobrar · ${session.table_name}` : "Cobrar";

  if (!detail || !session) {
    return (
      <>
        <ScreenHeader title={title} onBack={onBack} backLabel="Volver a la mesa" />
        <main className="mx-auto max-w-[33.5rem] space-y-3 px-3 pt-3" aria-busy="true" aria-label="Cargando la cuenta">
          <div className="h-40 rounded-2xl bg-sunken" />
        </main>
      </>
    );
  }

  const total = detail.total;
  const pending = detail.pending_rounds;
  const cookingCodes = detail.rounds.filter((r) => r.status === "preparing").map((r) => r.code);

  const payments: TablePayment[] = split
    ? split.map((r) => ({ method: r.method, amount: amountOf(r.amount) })).filter((p) => p.amount > 0)
    : method
      ? [{ method, amount: total }]
      : [];
  const paid = payments.reduce((s, p) => s + p.amount, 0);
  const diff = total - paid;
  const ready = payments.length > 0 && diff === 0 && pending === 0 && total > 0;
  const change = !split && method === "cash" && amountOf(received) > total ? amountOf(received) - total : 0;

  const serveAll = async () => {
    setBusy("serve");
    setError(null);
    try {
      for (const code of cookingCodes) {
        await panelFetch(`/api/tables/${sessionId}`, { method: "POST", body: { action: "serve_round", code }, onUnauthorized });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron marcar las rondas.");
    } finally {
      await onChanged();
      setBusy(null);
    }
  };

  const pay = async () => {
    setBusy("pay");
    setError(null);
    try {
      await panelFetch(`/api/tables/${sessionId}`, { method: "POST", body: { action: "close", payments }, onUnauthorized });
      setConfirming(false);
      await onChanged();
      onPaid(`${session.table_name} cobrada · ${formatARS(total)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cobrar la mesa.");
      setConfirming(false);
      await onChanged();
    } finally {
      setBusy(null);
    }
  };

  const methodChips = (selected: PaymentMethod | null, onPick: (m: PaymentMethod) => void, label: string) => (
    <div role="group" aria-label={label} className="grid grid-cols-3 gap-2">
      {PAYMENT_METHODS.map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={selected === m}
          onClick={() => onPick(m)}
          className={`min-h-14 rounded-2xl border-2 px-2 text-sm font-bold leading-tight ${
            selected === m ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink"
          }`}
        >
          {PAYMENT_LABELS[m]}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <ScreenHeader title={title} onBack={onBack} backLabel="Volver a la mesa" />

      <main className="mx-auto max-w-[33.5rem] space-y-4 px-3 pb-48 pt-3">
        <section aria-label="Cuenta" className="rounded-2xl border border-line bg-surface p-3">
          <BillList rounds={detail.rounds} total={total} />
        </section>

        {pending > 0 && (
          <div className="mood-note space-y-2">
            <p className="text-base">
              {pending === 1 ? "Hay 1 ronda en cocina." : `Hay ${pending} rondas en cocina.`} Para cobrar tienen que estar
              servidas.
            </p>
            <button type="button" disabled={busy !== null} onClick={() => void serveAll()} className="mood-btn-2 min-h-12">
              {busy === "serve" ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Check className="h-4 w-4" />}
              Marcar {pending === 1 ? "servida" : "todas servidas"}
            </button>
          </div>
        )}

        <section aria-labelledby="medio-de-pago" className="space-y-2.5">
          <h2 id="medio-de-pago" className="text-lg font-extrabold">
            ¿Cómo paga?
          </h2>
          {!split ? (
            <>
              {methodChips(method, setMethod, "Medio de pago")}
              {method === "cash" && (
                <label className="block">
                  <span className="mood-label">¿Con cuánto paga? (opcional)</span>
                  <input
                    inputMode="numeric"
                    value={received}
                    onChange={(e) => setReceived(e.target.value)}
                    placeholder={formatARS(total)}
                    className="mood-field tabular-nums"
                  />
                  {change > 0 && (
                    <span className="mt-1 block text-base font-extrabold tabular-nums">Vuelto: {formatARS(change)}</span>
                  )}
                </label>
              )}
              <button
                type="button"
                onClick={() =>
                  setSplit([
                    { method: method ?? "cash", amount: "" },
                    { method: method === "transfer" ? "card" : "transfer", amount: "" },
                  ])
                }
                className="mood-link"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Dividir el pago
              </button>
            </>
          ) : (
            <>
              {split.map((row, index) => (
                <fieldset key={index} className="space-y-2 rounded-2xl border border-line bg-surface p-3">
                  <legend className="px-1 text-sm font-bold text-ink-soft">Pago {index + 1}</legend>
                  {methodChips(
                    row.method,
                    (m) => setSplit((prev) => prev!.map((r, i) => (i === index ? { ...r, method: m } : r))),
                    `Medio del pago ${index + 1}`
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      inputMode="numeric"
                      aria-label={`Monto del pago ${index + 1}`}
                      value={row.amount}
                      onChange={(e) =>
                        setSplit((prev) => prev!.map((r, i) => (i === index ? { ...r, amount: e.target.value } : r)))
                      }
                      onFocus={() => {
                        // Si es el último y está vacío, propone lo que falta
                        if (!row.amount && diff > 0) {
                          setSplit((prev) => prev!.map((r, i) => (i === index ? { ...r, amount: String(diff) } : r)));
                        }
                      }}
                      placeholder="Monto"
                      className="mood-field tabular-nums"
                    />
                    {split.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSplit((prev) => prev!.filter((_, i) => i !== index))}
                        aria-label={`Quitar el pago ${index + 1}`}
                        className="mood-icon-btn"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </fieldset>
              ))}
              <div className="flex flex-wrap gap-x-4">
                {split.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setSplit((prev) => [...prev!, { method: "cash", amount: diff > 0 ? String(diff) : "" }])}
                    className="mood-link"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Otro pago
                  </button>
                )}
                <button type="button" onClick={() => setSplit(null)} className="mood-link">
                  Pagar con un solo medio
                </button>
              </div>
            </>
          )}
        </section>
        <ErrorNote>{error}</ErrorNote>
      </main>

      <BottomBar>
        {split && (
          <p
            role="status"
            className={`text-center text-base font-extrabold tabular-nums ${diff === 0 ? "text-done" : "text-danger"}`}
          >
            {diff === 0 ? "Los pagos suman justo" : diff > 0 ? `Falta ${formatARS(diff)}` : `Sobra ${formatARS(-diff)}`}
          </p>
        )}
        <button
          type="button"
          disabled={!ready || busy !== null || offline}
          // Un solo medio: el botón ya dice cuánto y cómo, y cobra. Pagos divididos: se confirma el detalle antes.
          onClick={() => (split ? setConfirming(true) : void pay())}
          className="mood-btn w-full tabular-nums"
        >
          {busy === "pay" ? (
            <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Wallet className="h-5 w-5" aria-hidden="true" />
          )}
          {offline
            ? "Sin conexión: esperá para cobrar"
            : pending > 0
              ? "Primero marcá lo de cocina"
              : !split && !method
                ? "Elegí cómo paga"
                : `Cobrar ${formatARS(total)}${!split && method ? ` · ${PAYMENT_LABELS[method]}` : ""}`}
        </button>
      </BottomBar>

      <Sheet open={confirming} onClose={() => setConfirming(false)} title={`¿Cobrar ${formatARS(total)}?`} closeLabel="Volver">
        {confirming && (
          <div className="space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <ul className="space-y-1 text-base tabular-nums">
              {payments.map((p, i) => (
                <li key={i} className="flex justify-between">
                  <span className="font-bold">{PAYMENT_LABELS[p.method]}</span>
                  {formatARS(p.amount)}
                </li>
              ))}
            </ul>
            <p className="text-sm text-ink-soft">{session.table_name} queda libre. El cobro no se puede deshacer.</p>
            <ErrorNote>{error}</ErrorNote>
            <button type="button" disabled={busy !== null} onClick={() => void pay()} className="mood-btn w-full">
              {busy === "pay" && <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />}
              Sí, cobrar
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="mood-btn-2 w-full">
              Volver
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}
