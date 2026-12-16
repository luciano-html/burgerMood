"use client";

import React, { useState } from "react";
import { ArrowRightLeft, Check, ChevronDown, Loader2, MoreHorizontal, Plus, Receipt, Wallet, X } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { panelFetch } from "@/components/admin/panel-api";
import { formatARS } from "@/lib/format";
import type { TableSessionDetail } from "@/lib/tables";
import type { Order } from "@/types/domain";
import { BillList } from "./BillList";
import { BottomBar, elapsed, ErrorNote, MesaChip, ScreenHeader, type MesaState } from "./mozo-ui";
import { draftCount } from "./round-draft";

/** Rondas servidas que se muestran abiertas; las más viejas se juntan en una línea. */
const SERVED_VISIBLE = 3;

export function TableScreen({
  sessionId,
  detail,
  freeTables,
  now,
  onBack,
  onAddRound,
  onPay,
  onChanged,
  onClosed,
  onUnauthorized,
}: {
  sessionId: string;
  detail: TableSessionDetail | undefined;
  freeTables: Array<{ id: string; name: string }>;
  now: number;
  onBack: () => void;
  onAddRound: () => void;
  onPay: () => void;
  onChanged: () => Promise<void>;
  /** La mesa quedó libre (se liberó): vuelve al plano con un aviso. */
  onClosed: (message: string) => void;
  onUnauthorized: () => void;
}) {
  const [sheet, setSheet] = useState<"more" | "bill" | "move" | "free" | null>(null);
  const [cancelling, setCancelling] = useState<Order | null>(null);
  const [showOld, setShowOld] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (body: Record<string, unknown>, key: string): Promise<boolean> => {
    setBusy(key);
    setError(null);
    try {
      await panelFetch(`/api/tables/${sessionId}`, { method: "POST", body, onUnauthorized });
      await onChanged();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar la mesa.");
      await onChanged();
      return false;
    } finally {
      setBusy(null);
    }
  };

  const session = detail?.session;
  const title = session?.table_name ?? "Mesa";

  if (!detail || !session) {
    return (
      <>
        <ScreenHeader title={title} onBack={onBack} backLabel="Volver a las mesas" />
        <main className="mx-auto max-w-[33.5rem] space-y-3 px-3 pt-3" aria-busy="true" aria-label="Cargando la mesa">
          <div className="h-5 w-2/3 rounded-lg bg-sunken" />
          <div className="h-28 rounded-2xl bg-sunken" />
          <div className="h-28 rounded-2xl bg-sunken" />
        </main>
      </>
    );
  }

  const active = session.status === "open" || session.status === "bill_requested";
  if (!active) {
    return (
      <>
        <ScreenHeader title={title} onBack={onBack} backLabel="Volver a las mesas" />
        <main className="mx-auto max-w-[33.5rem] px-3 pt-6 text-center">
          <p className="text-lg font-extrabold">
            {session.status === "closed" ? "Esta mesa ya se cobró." : "Esta mesa ya se liberó."}
          </p>
          <p className="mt-1 text-sm text-ink-soft">Lo hicieron desde otro dispositivo.</p>
          <button type="button" onClick={onBack} className="mood-btn mt-5 w-full">
            Volver a las mesas
          </button>
        </main>
      </>
    );
  }

  const rounds = [...detail.rounds].reverse(); // la más nueva arriba
  const live = rounds.filter((r) => r.status !== "cancelled");
  const pending = detail.pending_rounds;
  const billRequested = session.status === "bill_requested";
  const state: MesaState = billRequested ? "bill" : pending > 0 ? "kitchen" : "busy";
  const servedOld = rounds.filter((r) => r.status !== "preparing").slice(SERVED_VISIBLE);
  const visible = showOld ? rounds : rounds.filter((r) => !servedOld.includes(r));
  const draft = draftCount(sessionId);

  return (
    <>
      <ScreenHeader
        title={title}
        onBack={onBack}
        backLabel="Volver a las mesas"
        right={
          <button type="button" onClick={() => setSheet("more")} className="mood-btn-2 shrink-0 px-3" aria-haspopup="dialog">
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            Más
          </button>
        }
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums text-ink-soft">
          <MesaChip state={state} />
          <span className="font-mono font-bold text-ink">{session.code}</span>
          <span>
            {session.guests} {session.guests === 1 ? "persona" : "personas"} · abierta hace {elapsed(session.opened_at, now)}
            {session.opened_by_name ? ` · abrió ${session.opened_by_name}` : ""}
          </span>
        </div>
      </ScreenHeader>

      <main className="mx-auto max-w-[33.5rem] space-y-3 px-3 pb-44 pt-3">
        <ErrorNote>{error}</ErrorNote>

        {draft > 0 && (
          <button
            type="button"
            onClick={onAddRound}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-orange-deep bg-surface p-3 text-left"
          >
            <span>
              <span className="block font-extrabold">Ronda sin mandar</span>
              <span className="block text-sm text-ink-soft">
                {draft} {draft === 1 ? "producto cargado" : "productos cargados"}. Seguí cargando o mandala a cocina.
              </span>
            </span>
            <span className="mood-link shrink-0">Seguir</span>
          </button>
        )}

        {rounds.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-line-strong p-5 text-center">
            <p className="text-lg font-extrabold">Todavía no hay nada cargado</p>
            <p className="mt-1 text-sm text-ink-soft">Tocá «Cargar ronda» para tomar el pedido.</p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {visible.map((round) => (
              <RoundCard
                key={round.code}
                round={round}
                now={now}
                busy={busy === round.code}
                onServe={() => void act({ action: "serve_round", code: round.code }, round.code)}
                onAskCancel={() => setCancelling(round)}
              />
            ))}
            {servedOld.length > 0 && (
              <li>
                <button
                  type="button"
                  aria-expanded={showOld}
                  onClick={() => setShowOld((v) => !v)}
                  className="flex min-h-12 w-full items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface text-sm font-bold text-ink-soft"
                >
                  {showOld
                    ? "Ocultar las rondas viejas"
                    : `${servedOld.length} ${servedOld.length === 1 ? "ronda servida más" : "rondas servidas más"}`}
                  <ChevronDown className={`h-4 w-4 transition-transform ${showOld ? "rotate-180" : ""}`} />
                </button>
              </li>
            )}
          </ul>
        )}
      </main>

      <BottomBar>
        <p className="flex items-baseline justify-between text-base font-bold">
          Total de la mesa
          <span className="text-2xl font-extrabold tabular-nums">{formatARS(detail.total)}</span>
        </p>
        {billRequested ? (
          <button type="button" onClick={onPay} className="mood-btn w-full">
            <Wallet className="h-5 w-5" aria-hidden="true" />
            Cobrar
          </button>
        ) : (
          <button type="button" onClick={onAddRound} className="mood-btn w-full">
            <Plus className="h-5 w-5" aria-hidden="true" />
            {draft > 0 ? "Seguir cargando la ronda" : "Cargar ronda"}
          </button>
        )}
      </BottomBar>

      {/* Más: lo secundario */}
      <Sheet open={sheet === "more"} onClose={() => setSheet(null)} title={title} closeLabel="Cerrar opciones">
        {sheet === "more" && (
          <div className="grid gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {billRequested ? (
              <MenuButton icon={Plus} onClick={() => { setSheet(null); onAddRound(); }}>
                Cargar otra ronda
              </MenuButton>
            ) : (
              <MenuButton
                icon={Receipt}
                disabled={live.length === 0 || busy !== null}
                onClick={async () => {
                  if (await act({ action: "request_bill" }, "bill")) setSheet(null);
                }}
              >
                Pidió la cuenta
              </MenuButton>
            )}
            <MenuButton icon={Receipt} disabled={live.length === 0} onClick={() => setSheet("bill")}>
              Ver la cuenta
            </MenuButton>
            {!billRequested && live.length > 0 && (
              <MenuButton icon={Wallet} onClick={() => { setSheet(null); onPay(); }}>
                Cobrar ahora
              </MenuButton>
            )}
            <MenuButton icon={ArrowRightLeft} onClick={() => setSheet("move")}>
              Cambiar de mesa
            </MenuButton>
            {live.length === 0 && (
              <MenuButton icon={X} tone="danger" onClick={() => setSheet("free")}>
                Liberar la mesa
              </MenuButton>
            )}
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}
      </Sheet>

      {/* Ver la cuenta: para mostrársela al cliente */}
      <Sheet open={sheet === "bill"} onClose={() => setSheet(null)} title={`Cuenta · ${title}`} closeLabel="Cerrar la cuenta">
        {sheet === "bill" && (
          <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <BillList rounds={detail.rounds} total={detail.total} />
            <p className="mt-3 text-sm text-ink-soft">La cuenta en papel la imprime la caja desde el panel.</p>
          </div>
        )}
      </Sheet>

      <Sheet open={sheet === "move"} onClose={() => setSheet(null)} title="Cambiar de mesa" closeLabel="Cerrar cambio de mesa">
        {sheet === "move" && (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <ErrorNote>{error}</ErrorNote>
            {freeTables.length === 0 ? (
              <p className="text-base text-ink-soft">No hay mesas libres para pasar la cuenta.</p>
            ) : (
              <>
                <p className="text-sm text-ink-soft">¿A qué mesa libre se pasan? La cuenta conserva su código.</p>
                <div className="grid grid-cols-2 gap-2">
                  {freeTables.map((table) => (
                    <button
                      key={table.id}
                      type="button"
                      disabled={busy !== null}
                      onClick={async () => {
                        if (await act({ action: "move", table_id: table.id }, "move")) setSheet(null);
                      }}
                      className="mood-btn-2 min-h-14 text-base"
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

      <Sheet open={sheet === "free"} onClose={() => setSheet(null)} title="¿Liberar la mesa?" closeLabel="Cancelar">
        {sheet === "free" && (
          <div className="space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <p className="text-base">
              {title} queda libre sin cobrar nada. Usalo si se fueron sin pedir o la abriste por error.
            </p>
            <ErrorNote>{error}</ErrorNote>
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                if (await act({ action: "cancel" }, "free")) onClosed(`${title} quedó libre`);
              }}
              className="mood-btn w-full border-danger bg-danger text-white hover:bg-danger"
            >
              {busy === "free" && <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />}
              Sí, liberar la mesa
            </button>
            <button type="button" onClick={() => setSheet(null)} className="mood-btn-2 w-full">
              No, dejarla abierta
            </button>
          </div>
        )}
      </Sheet>

      <Sheet
        open={cancelling !== null}
        onClose={() => setCancelling(null)}
        title={cancelling ? `¿Anular la ronda ${cancelling.round_number}?` : "Anular ronda"}
        closeLabel="Cancelar"
      >
        {cancelling && (
          <div className="space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <p className="text-base">Deja de sumar a la cuenta. Si ya está en la plancha, avisale a la cocina.</p>
            <ErrorNote>{error}</ErrorNote>
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                if (await act({ action: "cancel_round", code: cancelling.code }, "cancel")) setCancelling(null);
              }}
              className="mood-btn w-full border-danger bg-danger text-white hover:bg-danger"
            >
              {busy === "cancel" && <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />}
              Sí, anular la ronda
            </button>
            <button type="button" onClick={() => setCancelling(null)} className="mood-btn-2 w-full">
              No, dejarla
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}

function MenuButton({
  icon: Icon,
  tone,
  disabled,
  onClick,
  children,
}: {
  icon: typeof Plus;
  tone?: "danger";
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`mood-btn-2 min-h-14 justify-start px-4 text-base ${tone === "danger" ? "text-danger" : ""}`}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
      {children}
    </button>
  );
}

function RoundCard({
  round,
  now,
  busy,
  onServe,
  onAskCancel,
}: {
  round: Order;
  now: number;
  busy: boolean;
  onServe: () => void;
  onAskCancel: () => void;
}) {
  const voided = round.status === "cancelled";
  const cooking = round.status === "preparing";

  return (
    <li
      className={`rounded-2xl border p-3 ${
        cooking ? "border-2 border-orange-deep bg-surface" : voided ? "border-line bg-sunken" : "border-line bg-surface"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-base font-extrabold">
          Ronda {round.round_number}
          <span className="font-normal text-ink-soft">
            {round.waiter_name ? ` · ${round.waiter_name}` : ""} · hace {elapsed(round.created_at, now)}
          </span>
        </p>
        {cooking ? (
          <MesaChip state="kitchen" />
        ) : voided ? (
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-voided-tint px-2 py-0.5 text-sm font-bold text-voided">
            <X className="h-4 w-4" aria-hidden="true" />
            Anulada
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-done-tint px-2 py-0.5 text-sm font-bold text-done">
            <Check className="h-4 w-4" aria-hidden="true" />
            Servida
          </span>
        )}
      </div>
      <ul className={`mt-1.5 space-y-1 text-base ${voided ? "text-ink-muted line-through" : ""}`}>
        {round.items.map((item, idx) => (
          <li key={`${item.productId}-${idx}`}>
            <span className="font-bold tabular-nums">{item.quantity}×</span> {item.name}
            {item.patties > 0 && !item.combo_items?.length ? ` (${item.variantLabel})` : ""}
            {item.comment.trim() && <p className="mood-note mt-1 px-2.5 py-1">{item.comment.trim()}</p>}
          </li>
        ))}
      </ul>
      {!voided && (
        <div className="mt-2.5 flex items-center gap-2">
          {cooking && (
            <button type="button" disabled={busy} onClick={onServe} className="mood-btn-2 min-h-12 flex-1 text-base">
              {busy ? <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" /> : <Check className="h-5 w-5" />}
              Servida
            </button>
          )}
          <button
            type="button"
            onClick={onAskCancel}
            className={`min-h-11 rounded-full px-3 text-sm font-bold text-danger underline underline-offset-4 ${cooking ? "" : "ml-auto"}`}
          >
            Anular
          </button>
        </div>
      )}
    </li>
  );
}
