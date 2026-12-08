"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Armchair } from "lucide-react";
import { StateChip } from "@/components/admin/status";
import { OpenTableDialog, TableSessionSheet } from "@/components/admin/TableSessionSheet";
import { panelFetch } from "@/components/admin/panel-api";
import { formatARS, minutesAgo } from "@/lib/format";
import type { TableSessionDetail } from "@/lib/tables";
import { isSessionActive } from "@/lib/tables-config";
import type { Order, Product, StoreSettings, TableConfig, TableSession } from "@/types/domain";

interface TablesPanelProps {
  settings: StoreSettings;
  sessions: TableSession[];
  orders: Order[];
  products: Product[];
  onRefresh: () => Promise<void>;
  onUnauthorized: () => void;
}

/**
 * Total y rondas en cocina salen de GET /api/tables/[id]. Se vuelve a pedir solo cuando el polling
 * trae un cambio en esa cuenta (en la sesión o en sus rondas).
 */
function useTableDetails(sessions: TableSession[], orders: Order[], onUnauthorized: () => void) {
  const [details, setDetails] = useState<Record<string, TableSessionDetail>>({});
  const seenRef = useRef<Record<string, string>>({});
  const unauthorizedRef = useRef(onUnauthorized);
  unauthorizedRef.current = onUnauthorized;

  const load = useCallback(async (id: string) => {
    try {
      const detail = await panelFetch<TableSessionDetail>(`/api/tables/${id}`, {
        onUnauthorized: () => unauthorizedRef.current(),
      });
      setDetails((prev) => ({ ...prev, [id]: detail }));
    } catch {
      delete seenRef.current[id]; // se reintenta en el próximo cambio
    }
  }, []);

  useEffect(() => {
    for (const session of sessions) {
      const signature = [
        session.updated_at,
        session.status,
        ...orders.filter((o) => o.table_session_id === session.id).map((o) => `${o.code}:${o.status}`),
      ].join("|");
      if (seenRef.current[session.id] !== signature) {
        seenRef.current[session.id] = signature;
        void load(session.id);
      }
    }
  }, [sessions, orders, load]);

  return { details, load };
}

export function TablesPanel({ settings, sessions, orders, products, onRefresh, onUnauthorized }: TablesPanelProps) {
  const [opening, setOpening] = useState<TableConfig | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const active = useMemo(() => sessions.filter(isSessionActive), [sessions]);
  const { details, load } = useTableDetails(active, orders, onUnauthorized);
  const byTable = useMemo(() => new Map(active.map((s) => [s.table_id, s])), [active]);

  // Mesas activas más las que tienen una cuenta abierta aunque se hayan desactivado o borrado
  const tables = useMemo(() => {
    const configured = (settings.tables ?? []).filter((t) => t.is_active || byTable.has(t.id));
    const known = new Set(configured.map((t) => t.id));
    const orphans: TableConfig[] = active
      .filter((s) => !known.has(s.table_id))
      .map((s) => ({ id: s.table_id, name: s.table_name, code: "", area: "Otras", capacity: 0, is_active: false }));
    return [...configured, ...orphans];
  }, [settings.tables, active, byTable]);

  const areas = useMemo(() => {
    const map = new Map<string, TableConfig[]>();
    for (const table of tables) {
      const area = table.area || "Salón";
      map.set(area, [...(map.get(area) ?? []), table]);
    }
    return [...map];
  }, [tables]);

  const freeTables = tables.filter((t) => t.is_active && !byTable.has(t.id));

  const changed = async () => {
    await onRefresh();
    if (sessionId) await load(sessionId);
  };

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

      <OpenTableDialog
        table={opening}
        onClose={() => setOpening(null)}
        onUnauthorized={onUnauthorized}
        onOpened={(id) => {
          setOpening(null);
          void onRefresh().then(() => load(id));
          setSessionId(id);
          void load(id);
        }}
      />

      <TableSessionSheet
        sessionId={sessionId}
        detail={sessionId ? (details[sessionId] ?? null) : null}
        freeTables={freeTables}
        products={products}
        settings={settings}
        onClose={() => setSessionId(null)}
        onChanged={changed}
        onUnauthorized={onUnauthorized}
      />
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
