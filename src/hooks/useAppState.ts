"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AppStateSnapshot } from "@/types/domain";

function getSnapshotFingerprint(data: AppStateSnapshot): string {
  return JSON.stringify({
    mode: data.mode,
    scope: data.scope,
    settings: data.settings,
    products: data.products,
    orders: data.orders,
    cash_closures: data.cash_closures,
    table_sessions: data.table_sessions,
    role: data.role,
  });
}

/**
 * Sincronización viva por polling cada 2,5 s contra `/api/state`.
 * El navegador no se conecta directo a Supabase: con la cookie de sesión válida el servidor devuelve el
 * snapshot completo (pedidos y cierres); sin sesión solo devuelve configuración y carta.
 */
export function useAppState(
  initialState: AppStateSnapshot,
  authed?: boolean,
  options: {
    /**
     * Con sesión, el servidor respondió el snapshot público: la sesión se cayó (venció, cambió el
     * PIN o desactivaron al mozo). Sin esto la pantalla mostraría las mesas vacías.
     */
    onSessionLost?: () => void;
    /**
     * Cada cuánto se consulta, en ms (2,5 s por defecto, lo que necesita el panel). La tienda usa
     * mucho más: el snapshot pesa ~36 KB y la carta casi no cambia mientras el cliente la mira.
     */
    intervalMs?: number;
    /** Con la pestaña oculta no se consulta; al volver se pide el estado al instante. */
    pauseWhenHidden?: boolean;
  } = {}
) {
  const { intervalMs = 2500, pauseWhenHidden = false } = options;
  const [state, setState] = useState<AppStateSnapshot>(initialState);
  /** `true` si el último sondeo no llegó al servidor (sin red o servidor caído). */
  const [offline, setOffline] = useState(false);
  const sessionLostRef = useRef(options.onSessionLost);
  sessionLostRef.current = options.onSessionLost;

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) {
        setOffline(true);
        return;
      }
      setOffline(false);
      const data = (await res.json()) as AppStateSnapshot;
      if (authed && data.scope === "public" && sessionLostRef.current) {
        sessionLostRef.current();
        return;
      }
      setState((prev) =>
        getSnapshotFingerprint(prev) === getSnapshotFingerprint(data) ? prev : data
      );
    } catch {
      // Mantiene el último estado válido si hay microcorte de red
      setOffline(true);
    }
  }, [authed]);

  useEffect(() => {
    let interval: number | undefined;
    const start = () => {
      if (interval !== undefined) return;
      interval = window.setInterval(() => {
        void refresh();
      }, intervalMs);
    };
    const stop = () => {
      window.clearInterval(interval);
      interval = undefined;
    };

    void refresh();
    if (!pauseWhenHidden || !document.hidden) start();
    if (!pauseWhenHidden) return stop;

    const onVisibility = () => {
      if (document.hidden) stop();
      else {
        void refresh();
        start();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh, intervalMs, pauseWhenHidden]);

  return { state, setState, refresh, isSyncing: false, offline };
}
