"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { panelFetch } from "@/components/admin/panel-api";
import type { TableSessionDetail } from "@/lib/tables";
import { isSessionActive } from "@/lib/tables-config";
import type { Order, StoreSettings, TableConfig, TableSession } from "@/types/domain";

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

interface TablesOptions {
  settings: StoreSettings;
  sessions: TableSession[];
  orders: Order[];
  onRefresh: () => Promise<void>;
  onUnauthorized: () => void;
}

export type TableState = "free" | "busy" | "bill";

/** Mesas, sus cuentas y qué diálogo está abierto. */
export function useTables({ settings, sessions, orders, onRefresh, onUnauthorized }: TablesOptions) {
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

  const rows = tables.map((table) => {
    const session = byTable.get(table.id);
    const state: TableState = !session ? "free" : session.status === "bill_requested" ? "bill" : "busy";
    return { table, session, state, detail: session ? details[session.id] : undefined };
  });

  const changed = async () => {
    await onRefresh();
    if (sessionId) await load(sessionId);
  };

  return {
    tables,
    rows,
    areas,
    active,
    freeTables,
    details,
    load,
    opening,
    setOpening,
    sessionId,
    setSessionId,
    changed,
    open: (row: { table: TableConfig; session?: TableSession }) =>
      row.session ? setSessionId(row.session.id) : setOpening(row.table),
    onRefresh,
    onUnauthorized,
  };
}

export type Tables = ReturnType<typeof useTables>;
