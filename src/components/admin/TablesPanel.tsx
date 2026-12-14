"use client";

import React from "react";
import { Armchair } from "lucide-react";
import { StateChip } from "@/components/admin/status";
import { useTables } from "@/components/admin/hooks/useTables";
import { TableDialogs } from "@/components/admin/TableDialogs";
import { formatARS, minutesAgo } from "@/lib/format";
import type { TableSessionDetail } from "@/lib/tables";
import type { Order, Product, StoreSettings, TableConfig, TableSession } from "@/types/domain";

interface TablesPanelProps {
  settings: StoreSettings;
  sessions: TableSession[];
  orders: Order[];
  products: Product[];
  onRefresh: () => Promise<void>;
  onUnauthorized: () => void;
}

export function TablesPanel({ settings, sessions, orders, products, onRefresh, onUnauthorized }: TablesPanelProps) {
  const tablesState = useTables({ settings, sessions, orders, onRefresh, onUnauthorized });
  const { tables, areas, active, freeTables, details, setOpening, setSessionId } = tablesState;
  const byTable = new Map(active.map((s) => [s.table_id, s]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="mood-name text-[1.875rem]">Mesas</h2>
        <p className="text-sm text-ink-soft tabular-nums">
          {active.length} {active.length === 1 ? "ocupada" : "ocupadas"} · {freeTables.length}{" "}
          {freeTables.length === 1 ? "libre" : "libres"}
        </p>
      </div>

      {tables.length === 0 && (
        <div className="rounded-xl border border-dashed border-line-strong p-8 text-center text-ink-soft">
          <Armchair className="mx-auto mb-2 h-7 w-7" />
          <p className="text-sm">No hay mesas cargadas. El encargado las crea en Configuración.</p>
        </div>
      )}

      {areas.map(([area, list]) => (
        <section key={area} aria-label={area}>
          {areas.length > 1 && <h3 className="mb-2 text-lg font-bold">{area}</h3>}
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {list.map((table) => {
              const session = byTable.get(table.id);
              return (
                <li key={table.id}>
                  <TableCard
                    table={table}
                    session={session}
                    detail={session ? details[session.id] : undefined}
                    onClick={() => (session ? setSessionId(session.id) : setOpening(table))}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <TableDialogs tables={tablesState} products={products} settings={settings} />
    </div>
  );
}

function TableCard({
  table,
  session,
  detail,
  onClick,
}: {
  table: TableConfig;
  session?: TableSession;
  detail?: TableSessionDetail;
  onClick: () => void;
}) {
  const state = !session ? "free" : session.status === "bill_requested" ? "bill" : "busy";
  const border = {
    free: "border border-dashed border-line-strong",
    busy: "border-2 border-info",
    bill: "border-2 border-ink",
  }[state];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-full min-h-32 w-full flex-col items-start gap-1.5 rounded-2xl bg-surface p-3 text-left transition-shadow hover:shadow-float motion-reduce:transition-none ${border}`}
    >
      <span className="text-lg font-bold leading-tight">{table.name}</span>
      <StateChip state={state} />
      {session ? (
        <>
          {detail && detail.pending_rounds > 0 && (
            <StateChip state="kitchen">
              {detail.pending_rounds} en cocina
            </StateChip>
          )}
          <span className="mt-auto text-xs tabular-nums text-ink-muted">
            <span className="font-mono">{session.code}</span> · {minutesAgo(session.opened_at)}
          </span>
          <span className="text-lg font-extrabold tabular-nums">{detail ? formatARS(detail.total) : "…"}</span>
        </>
      ) : (
        <span className="mt-auto text-xs text-ink-muted">
          {table.capacity ? `Para ${table.capacity}` : "Tocá para abrir"}
        </span>
      )}
    </button>
  );
}
