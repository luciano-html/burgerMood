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
  } = {}
) {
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
    void refresh();
    const interval = window.setInterval(() => {
      void refresh();
    }, 2500);
    return () => window.clearInterval(interval);
  }, [refresh]);

  return { state, setState, refresh, isSyncing: false, offline };
}
