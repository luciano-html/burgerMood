"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAdminSession } from "@/components/admin/hooks/useAdminSession";
import { useTables } from "@/components/admin/hooks/useTables";
import { OpenTableDialog } from "@/components/admin/TableSessionSheet";
import { useAppState } from "@/hooks/useAppState";
import type { AppStateSnapshot, Order, TableConfig } from "@/types/domain";
import { OfflineBanner, Toast, useNow } from "./mozo-ui";
import { MozoLogin } from "./MozoLogin";
import { PayScreen } from "./PayScreen";
import { pruneDrafts } from "./round-draft";
import { RoundScreen } from "./RoundScreen";
import { TableMap, type MesaRow } from "./TableMap";
import { TableScreen } from "./TableScreen";

type View =
  | { name: "map" }
  | { name: "table"; id: string }
  | { name: "round"; id: string }
  | { name: "pay"; id: string };

/**
 * Pantallas como una pila ligada al historial del navegador: el botón «atrás» del celular vuelve
 * una pantalla en vez de salir de la app.
 */
function useScreenStack() {
  const [stack, setStack] = useState<View[]>([{ name: "map" }]);
  const stackRef = useRef(stack);
  stackRef.current = stack;

  useEffect(() => {
    window.history.replaceState({ mozoDepth: 0 }, "");
    const onPop = (event: PopStateEvent) => {
      const depth = typeof event.state?.mozoDepth === "number" ? event.state.mozoDepth : 0;
      setStack((prev) => prev.slice(0, Math.max(1, depth + 1)));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const push = useCallback((...views: View[]) => {
    let depth = stackRef.current.length - 1;
    for (const view of views) {
      depth += 1;
      window.history.pushState({ mozoDepth: depth }, "");
    }
    setStack((prev) => [...prev, ...views]);
  }, []);

  const back = useCallback(() => {
    if (stackRef.current.length > 1) window.history.back();
  }, []);

  const home = useCallback(() => {
    const steps = stackRef.current.length - 1;
    if (steps > 0) window.history.go(-steps);
  }, []);

  return { view: stack[stack.length - 1], push, back, home };
}

export function MozoApp({ initialState }: { initialState: AppStateSnapshot }) {
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [opening, setOpening] = useState<TableConfig | null>(null);
  const session = useAdminSession();
  const nav = useScreenStack();
  const now = useNow();

  const lost = useCallback(() => {
    setNotice("Tu sesión se cerró. Entrá de nuevo con tu PIN. Si estabas cargando una ronda, quedó guardada.");
    session.handleUnauthorized();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { state, refresh, offline } = useAppState(initialState, session.unlocked, { onSessionLost: lost });
  const sessions = state.table_sessions ?? [];
  const tables = useTables({
    settings: state.settings,
    sessions,
    orders: state.orders,
    onRefresh: refresh,
    onUnauthorized: lost,
  });
  const loaded = session.unlocked && state.scope === "admin";

  useEffect(() => {
    if (loaded) pruneDrafts(tables.active.map((s) => s.id));
  }, [loaded, tables.active]);

  // Cada pantalla de mesa pide su detalle al entrar (después lo refresca el sondeo)
  const viewId = nav.view.name === "map" ? null : nav.view.id;
  useEffect(() => {
    if (viewId && session.unlocked) void tables.load(viewId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewId, session.unlocked]);

  const changed = useCallback(async () => {
    await refresh();
    if (viewId) await tables.load(viewId);
  }, [refresh, viewId, tables]);

  const logout = async () => {
    setNotice(null);
    nav.home();
    await session.handleLogout();
  };

  if (session.checkingSession) {
    return <main className="min-h-dvh bg-paper" aria-busy="true" aria-label="Verificando la sesión" />;
  }

  if (!session.unlocked) {
    return (
      <MozoLogin
        pin={session.pinInput}
        onPin={(value) => {
          session.setPinInput(value);
          session.setPinError(false);
        }}
        error={session.pinError}
        locked={session.pinLocked}
        notice={notice}
        onSubmit={(e) => {
          setNotice(null);
          void session.handleUnlock(e);
        }}
      />
    );
  }

  const isOwner = !session.isWaiter;
  const greeting = isOwner ? "Salón · Dueño" : `Hola, ${session.staffName ?? "mozo"}`;
  const detail = viewId ? tables.details[viewId] : undefined;
  const openRow = (row: MesaRow) => {
    if (row.session) nav.push({ name: "table", id: row.session.id });
    else setOpening(row.table);
  };
  const roundNumber = (detail?.rounds.length ?? 0) + 1;

  let screen: React.ReactNode;
  if (nav.view.name === "map") {
    screen = (
      <TableMap
        greeting={greeting}
        logoutLabel={isOwner ? "Salir" : "Cambiar de mozo"}
        rows={tables.rows}
        areas={tables.areas}
        orders={state.orders}
        now={now}
        loading={!loaded}
        onLogout={() => void logout()}
        onSelect={openRow}
      />
    );
  } else if (nav.view.name === "table") {
    const id = nav.view.id;
    screen = (
      <TableScreen
        key={id}
        sessionId={id}
        detail={detail}
        freeTables={tables.freeTables}
        now={now}
        onBack={nav.back}
        onAddRound={() => nav.push({ name: "round", id })}
        onPay={() => nav.push({ name: "pay", id })}
        onChanged={changed}
        onClosed={(message) => {
          setToast(message);
          nav.home();
        }}
        onUnauthorized={lost}
      />
    );
  } else if (nav.view.name === "round") {
    screen = (
      <RoundScreen
        key={nav.view.id}
        sessionId={nav.view.id}
        tableName={detail?.session.table_name ?? "Mesa"}
        roundNumber={roundNumber}
        products={state.products}
        settings={state.settings}
        offline={offline}
        onBack={nav.back}
        onSent={(round: Order) => {
          setToast(round.round_number ? `Ronda ${round.round_number} en cocina` : "Ronda en cocina");
          void changed();
          nav.back();
        }}
        onUnauthorized={lost}
      />
    );
  } else {
    screen = (
      <PayScreen
        key={nav.view.id}
        sessionId={nav.view.id}
        detail={detail}
        offline={offline}
        onBack={nav.back}
        onChanged={changed}
        onPaid={(message) => {
          setToast(message);
          nav.home();
        }}
        onUnauthorized={lost}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <OfflineBanner offline={offline} />
      {screen}
      <Toast message={toast} onDone={() => setToast(null)} />
      <OpenTableDialog
        table={opening}
        onClose={() => setOpening(null)}
        onOpened={(id) => {
          setOpening(null);
          void refresh();
          // Abrir la mesa lleva directo a cargar la ronda; «atrás» vuelve a la mesa
          nav.push({ name: "table", id }, { name: "round", id });
        }}
        onUnauthorized={lost}
      />
    </div>
  );
}
