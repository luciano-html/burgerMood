"use client";

import React from "react";
import { LogOut } from "lucide-react";
import { formatARS } from "@/lib/format";
import type { Order, TableConfig, TableSession } from "@/types/domain";
import type { TableSessionDetail } from "@/lib/tables";
import { elapsed, MESA_STATE, MesaChip, type MesaState } from "./mozo-ui";

export interface MesaRow {
  table: TableConfig;
  session?: TableSession;
  detail?: TableSessionDetail;
}

/** Estado que ve el mozo: la cuenta pedida manda sobre la cocina, y la cocina sobre «ocupada». */
export function mesaState(row: MesaRow, orders: Order[]): { state: MesaState; kitchenSince: string | null } {
  if (!row.session) return { state: "free", kitchenSince: null };
  const cooking = orders
    .filter((o) => o.table_session_id === row.session!.id && o.status === "preparing")
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const pending = row.detail ? row.detail.pending_rounds : cooking.length;
  if (row.session.status === "bill_requested") return { state: "bill", kitchenSince: null };
  if (pending > 0) return { state: "kitchen", kitchenSince: cooking[0]?.created_at ?? null };
  return { state: "busy", kitchenSince: null };
}

export function mesaTotal(row: MesaRow, orders: Order[]): number {
  if (row.detail) return row.detail.total;
  if (!row.session) return 0;
  return orders
    .filter((o) => o.table_session_id === row.session!.id && o.status !== "cancelled")
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
}

export function TableMap({
  greeting,
  logoutLabel,
  rows,
  areas,
  orders,
  now,
  loading,
  onLogout,
  onSelect,
}: {
  greeting: string;
  logoutLabel: string;
  rows: MesaRow[];
  areas: Array<[string, TableConfig[]]>;
  orders: Order[];
  now: number;
  loading: boolean;
  onLogout: () => void;
  onSelect: (row: MesaRow) => void;
}) {
  const byId = new Map(rows.map((r) => [r.table.id, r]));
  const states = rows.map((r) => mesaState(r, orders).state);
  const count = (s: MesaState) => states.filter((x) => x === s).length;
  const summary = [
    count("kitchen") && `${count("kitchen")} en cocina`,
    count("bill") && `${count("bill")} ${count("bill") === 1 ? "pidió" : "pidieron"} la cuenta`,
    count("busy") && `${count("busy")} ${count("busy") === 1 ? "ocupada" : "ocupadas"}`,
    `${count("free")} ${count("free") === 1 ? "libre" : "libres"}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const multiArea = areas.length > 1;
  // «Para 4» solo si las mesas no son todas iguales: si no, es el mismo dato repetido en cada ficha libre.
  const showCapacity = new Set(rows.map((r) => r.table.capacity)).size > 1;

  return (
    <>
      <header className="mozo-top sticky top-0 z-20 border-b border-line bg-paper px-3 pb-2 pt-2">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <p className="min-w-0 flex-1 text-lg font-extrabold leading-tight">{greeting}</p>
          <button type="button" onClick={onLogout} className="mood-btn-2 shrink-0 px-3">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {logoutLabel}
          </button>
        </div>
        {!loading && rows.length > 0 && (
          <p className="mx-auto mt-0.5 max-w-lg text-sm font-semibold tabular-nums text-ink-soft">{summary}</p>
        )}
        {multiArea && (
          <nav aria-label="Sectores" className="mx-auto mt-1.5 flex max-w-lg gap-2 overflow-x-auto pb-0.5">
            {areas.map(([area]) => (
              <a
                key={area}
                href={`#sector-${encodeURIComponent(area)}`}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm font-bold"
              >
                {area}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-[33.5rem] px-3 pb-10 pt-3">
        <h1 className="sr-only">Mesas</h1>
        {loading ? (
          <div className="grid grid-cols-2 gap-2.5" aria-busy="true" aria-label="Cargando mesas">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-[7.5rem] rounded-2xl bg-sunken" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-line-strong p-5 text-center">
            <p className="text-lg font-extrabold">Todavía no hay mesas cargadas</p>
            <p className="mt-1 text-sm text-ink-soft">Pedile al dueño que las agregue en Configuración → Mesas.</p>
          </div>
        ) : (
          areas.map(([area, tables]) => (
            <section key={area} id={`sector-${encodeURIComponent(area)}`} className="mb-5 scroll-mt-36">
              {multiArea && <h2 className="mb-2 text-base font-extrabold text-ink-soft">{area}</h2>}
              <ul className="grid grid-cols-2 gap-2.5">
                {tables.map((table) => {
                  const row = byId.get(table.id);
                  if (!row) return null;
                  return (
                    <li key={table.id}>
                      <MesaCard row={row} orders={orders} now={now} onSelect={onSelect} showCapacity={showCapacity} />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </main>
    </>
  );
}

function MesaCard({
  row,
  orders,
  now,
  onSelect,
  showCapacity,
}: {
  row: MesaRow;
  orders: Order[];
  now: number;
  onSelect: (row: MesaRow) => void;
  showCapacity: boolean;
}) {
  const { state, kitchenSince } = mesaState(row, orders);
  const { session, table } = row;
  const total = mesaTotal(row, orders);

  return (
    <button
      type="button"
      onClick={() => onSelect(row)}
      className={`flex ${session ? "min-h-[7.5rem]" : "min-h-[5.5rem]"} w-full flex-col items-start gap-1.5 rounded-2xl p-3 text-left transition-transform active:scale-[0.98] motion-reduce:transition-none ${MESA_STATE[state].card}`}
    >
      <span className="text-xl font-extrabold leading-tight text-ink">{table.name}</span>
      <MesaChip state={state}>
        {state === "kitchen" && kitchenSince ? `En cocina · ${elapsed(kitchenSince, now)}` : undefined}
      </MesaChip>
      {session ? (
        <span className="mt-auto w-full">
          <span className="block text-lg font-extrabold tabular-nums text-ink">{formatARS(total)}</span>
          <span className="block text-sm tabular-nums text-ink-soft">
            {elapsed(session.opened_at, now)}
            {session.opened_by_name ? ` · ${session.opened_by_name}` : ""}
          </span>
        </span>
      ) : showCapacity && table.capacity > 0 ? (
        <span className="mt-auto text-sm text-ink-soft">Para {table.capacity}</span>
      ) : null}
    </button>
  );
}
