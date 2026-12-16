"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, Circle, Flame, Receipt, TriangleAlert, Users, WifiOff } from "lucide-react";

/** Estados de una mesa en la vista del mozo (brief: color + ícono + palabra, tonos de flow.ts). */
export type MesaState = "free" | "busy" | "kitchen" | "bill";

export const MESA_STATE = {
  free: {
    label: "Libre",
    icon: Circle,
    card: "border-2 border-dashed border-line-strong bg-transparent text-ink-soft",
    chip: "border border-dashed border-line-strong text-ink-soft",
  },
  busy: {
    label: "Ocupada",
    icon: Users,
    card: "border-2 border-ink bg-surface text-ink",
    chip: "bg-ink text-surface",
  },
  kitchen: {
    label: "En cocina",
    icon: Flame,
    card: "border-2 border-orange-deep bg-orange-tint text-ink",
    chip: "bg-orange text-ink",
  },
  bill: {
    label: "Pidió la cuenta",
    icon: Receipt,
    card: "border-2 border-warn bg-warn-tint text-ink",
    chip: "bg-amber text-ink",
  },
} as const;

export function MesaChip({ state, children }: { state: MesaState; children?: React.ReactNode }) {
  const { icon: Icon, chip, label } = MESA_STATE[state];
  return (
    <span className={`inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-sm font-bold ${chip}`}>
      <Icon className="h-4 w-4" aria-hidden="true" />
      {children ?? label}
    </span>
  );
}

/** Minutos transcurridos, en palabras cortas: «8 min», «1 h 10 min». */
export function elapsed(iso: string | null | undefined, now: number): string {
  if (!iso) return "";
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "recién";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Reloj que avanza cada 30 s para los «hace X min». */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Encabezado fijo de cada pantalla. `mozo-top` le hace lugar al selector de demos. */
export function ScreenHeader({
  title,
  onBack,
  backLabel = "Volver",
  right,
  children,
}: {
  title: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="mozo-top sticky top-0 z-20 border-b border-line bg-paper px-3 pb-2 pt-2">
      <div className="mx-auto flex max-w-lg items-center gap-2">
        {onBack && (
          <button type="button" onClick={onBack} aria-label={backLabel} className="mood-icon-btn">
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <h1 className="mood-name min-w-0 flex-1 text-[1.875rem]">{title}</h1>
        {right}
      </div>
      {children && <div className="mx-auto mt-1 max-w-lg">{children}</div>}
    </header>
  );
}

/** Barra de abajo con la acción principal, al alcance del pulgar. */
export function BottomBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface px-3 pt-2.5 shadow-float pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-lg space-y-2">{children}</div>
    </div>
  );
}

export function OfflineBanner({ offline }: { offline: boolean }) {
  if (!offline) return null;
  return (
    <p role="status" className="flex items-start gap-2 bg-ink px-4 py-2 text-sm font-semibold text-surface">
      <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      Sin conexión. Lo que ves puede estar viejo; reintentamos solos.
    </p>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="mood-error">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

/** Aviso corto que confirma lo que pasó («Ronda 2 en cocina»). */
export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(onDone, 3500);
    return () => window.clearTimeout(id);
  }, [message, onDone]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-28 z-30 flex justify-center px-4">
      {message && (
        <p className="rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-surface shadow-float">{message}</p>
      )}
    </div>
  );
}
