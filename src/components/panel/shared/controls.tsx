"use client";

import React from "react";
import { Bell, BellOff, Clock, LifeBuoy, LogOut, Plus, Search, Wallet } from "lucide-react";
import { WspModeMenu } from "@/components/admin/WspSendControls";
import type { Panel } from "@/components/panel/shared/usePanel";
import { ORDER_CODE_PREFIX } from "@/lib/brand";
import { formatARS, formatTimeAR } from "@/lib/format";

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

/** Modo de WhatsApp, sonido, reporte y salida. */
export function Tools({ panel, labels = false }: { panel: Panel; labels?: boolean }) {
  const { soundEnabled, setSoundEnabled } = panel.orders;
  const text = (value: string) => (labels ? <span>{value}</span> : null);
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {!panel.isWaiter && <WspModeMenu />}
      <button
        type="button"
        onClick={() => setSoundEnabled((s) => !s)}
        aria-label={soundEnabled ? "Silenciar alertas" : "Activar sonido de alertas"}
        className={toolButton}
      >
        {soundEnabled ? <Bell className="h-4 w-4 text-orange-deep" /> : <BellOff className="h-4 w-4" />}
        {text(soundEnabled ? "Sonido" : "Silencio")}
      </button>
      <button type="button" onClick={() => panel.setReport({ open: true })} aria-label="Reportar un problema" className={toolButton}>
        <LifeBuoy className="h-4 w-4" />
        {text("Reportar")}
      </button>
      <button type="button" onClick={() => void panel.session.handleLogout()} aria-label="Cerrar sesión" className={toolButton}>
        <LogOut className="h-4 w-4" />
        {text("Salir")}
      </button>
    </div>
  );
}

export function SearchBox({ panel, className = "" }: { panel: Panel; className?: string }) {
  return (
    <label className={`relative block ${className}`}>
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

export function PosButton({ panel, short = false }: { panel: Panel; short?: boolean }) {
  const label = short ? "Mostrador" : "Pedido mostrador";
  if (panel.isWaiter) return null;
  return (
    <button
      type="button"
      onClick={() => panel.setPosOpen(true)}
      aria-label="Pedido mostrador"
      className="mood-btn !min-h-11 min-w-11 !rounded-xl whitespace-nowrap px-3 text-sm sm:px-4"
    >
      <Plus className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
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
      aria-label={`Cerrar caja, ${formatARS(cash.total)}`}
      onClick={() => panel.setCloseCashOpen(true)}
      className={`${toolButton} whitespace-nowrap !text-ink tabular-nums disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <Wallet className="h-4 w-4 text-orange-deep" />
      <span className="hidden sm:inline">Cerrar caja ·</span>
      {formatARS(cash.total)}
    </button>
  );
}
