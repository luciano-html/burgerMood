"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bell, BellOff, Check, Clock, LifeBuoy, LogOut, MoreHorizontal, Plus, Search, Wallet } from "lucide-react";
import type { Panel } from "@/components/panel/shared/usePanel";
import { ORDER_CODE_PREFIX } from "@/lib/brand";
import { formatARS, formatTimeAR } from "@/lib/format";
import { WSP_MODES, setWspMode, useWspMode } from "@/lib/wsp-send";

export const toolButton =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-bold text-ink-soft hover:border-line-strong hover:text-ink";

/** Abierto o cerrado. Con horario automático, el pisado manual se puede deshacer. */
export function StoreSwitch({ panel, compact = false }: { panel: Panel; compact?: boolean }) {
  const { storeOpen, handleToggleStoreOpen, handleBackToSchedule } = panel.store;
  if (panel.isWaiter) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleToggleStoreOpen}
        aria-label={storeOpen.open ? "Local abierto. Tocá para cerrar" : "Local cerrado. Tocá para abrir"}
        className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-extrabold ${
          storeOpen.open ? "border-done bg-done-tint text-done" : "border-danger bg-danger-tint text-danger"
        }`}
      >
        <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${storeOpen.open ? "bg-done" : "bg-danger"}`} />
        {storeOpen.open ? "Abierto" : "Cerrado"}
      </button>
      {!compact && panel.settings.auto_schedule && storeOpen.source === "override" && (
        <button type="button" onClick={handleBackToSchedule} className={`${toolButton} !border-warn !bg-warn-tint !text-warn`}>
          <Clock className="h-4 w-4" />
          Manual hasta {storeOpen.nextChangeAt ? formatTimeAR(storeOpen.nextChangeAt) : "…"} · Volver a automático
        </button>
      )}
    </div>
  );
}

export const menuItem =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-bold text-ink hover:bg-sunken";

/**
 * Lo que no se usa en cada pedido (sonido, cómo se manda el WhatsApp, reportar y salir) va detrás de un solo botón.
 * El encabezado queda con lo que se toca todo el turno: estado del local, buscar, pedido de mostrador y cerrar caja.
 */
export function Tools({ panel }: { panel: Panel; labels?: boolean }) {
  return (
    <MoreMenu
      soundEnabled={panel.orders.soundEnabled}
      onToggleSound={() => panel.orders.setSoundEnabled((s) => !s)}
      isWaiter={panel.isWaiter}
      onReport={() => panel.setReport({ open: true })}
      onLogout={() => void panel.session.handleLogout()}
    />
  );
}

/** El menú «Más» en sí: lo comparten el panel de gestión (/admin) y las cuatro versiones de demo. */
export function MoreMenu({
  soundEnabled,
  onToggleSound,
  isWaiter,
  onReport,
  onLogout,
  children,
}: {
  soundEnabled: boolean;
  onToggleSound: () => void;
  isWaiter: boolean;
  onReport: () => void;
  onLogout: () => void;
  /** Enlaces extra (por ejemplo «Abrir la tienda»), arriba de «Reportar un problema». */
  children?: React.ReactNode;
}) {
  const mode = useWspMode();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={toolButton}
      >
        {!soundEnabled && <BellOff className="h-4 w-4 text-danger" aria-label="Sonido silenciado" />}
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        Más
      </button>
      {open && (
        <div
          role="menu"
          aria-label="Más opciones"
          className="fixed inset-x-3 z-50 mt-2 rounded-2xl border border-line-strong bg-surface p-1.5 text-ink shadow-sheet md:absolute md:inset-x-auto md:right-0 md:w-80"
        >
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={soundEnabled}
            onClick={run(onToggleSound)}
            className={menuItem}
          >
            {soundEnabled ? <Bell className="h-4 w-4 text-orange-deep" /> : <BellOff className="h-4 w-4 text-danger" />}
            {soundEnabled ? "Sonido de alertas: activado" : "Sonido de alertas: silenciado"}
          </button>

          {!isWaiter && (
            <div role="group" aria-label="Enviar WhatsApp por" className="mt-1 border-t border-line pt-1">
              <p className="px-2.5 pb-0.5 pt-1.5 text-sm font-bold text-ink-soft">Enviar WhatsApp por (este equipo)</p>
              {WSP_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={m.id === mode}
                  onClick={run(() => setWspMode(m.id))}
                  className={`${menuItem} items-start py-1.5 ${m.id === mode ? "bg-orange-tint" : ""}`}
                >
                  <span className="mt-0.5 h-4 w-4 shrink-0">{m.id === mode && <Check className="h-4 w-4 text-orange-deep" />}</span>
                  <span>
                    <span className="block">{m.label}</span>
                    <span className="block text-sm font-normal text-ink-soft">{m.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-1 border-t border-line pt-1">
            {children}
            <button type="button" role="menuitem" onClick={run(onReport)} className={menuItem}>
              <LifeBuoy className="h-4 w-4" />
              Reportar un problema
            </button>
            <button type="button" role="menuitem" onClick={run(onLogout)} className={menuItem}>
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SearchBox({ panel, className = "" }: { panel: Panel; className?: string }) {
  return (
    <label className={`relative block basis-full sm:basis-0 ${className}`}>
      <span className="sr-only">Buscar pedidos</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
      <input
        type="search"
        value={panel.orders.searchQuery}
        onChange={(e) => panel.orders.setSearchQuery(e.target.value)}
        placeholder={`Buscar #${ORDER_CODE_PREFIX}, cliente, zona o calle…`}
        className="min-h-11 w-full rounded-xl border border-line-strong bg-surface py-2 pl-9 pr-3 text-sm placeholder:text-ink-muted"
      />
    </label>
  );
}

/** «Pedido de mostrador» siempre con palabra: en el celular, la versión corta. */
export function PosButton({ panel }: { panel: Panel; short?: boolean }) {
  if (panel.isWaiter) return null;
  return (
    <button
      type="button"
      onClick={() => panel.setPosOpen(true)}
      className="mood-btn !min-h-11 min-w-11 !rounded-xl whitespace-nowrap px-3 text-sm sm:px-4"
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      <span className="sm:hidden" aria-hidden="true">
        Mostrador
      </span>
      <span className="sr-only sm:not-sr-only">Pedido de mostrador</span>
    </button>
  );
}

export function CloseCashButton({ panel }: { panel: Panel }) {
  if (panel.isWaiter) return null;
  const { cash } = panel.orders;
  return (
    <button
      type="button"
      disabled={cash.count === 0}
      onClick={() => panel.setCloseCashOpen(true)}
      className={`${toolButton} whitespace-nowrap !text-ink tabular-nums disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <Wallet className="h-4 w-4 text-orange-deep" aria-hidden="true" />
      Cerrar caja · {formatARS(cash.total)}
    </button>
  );
}
