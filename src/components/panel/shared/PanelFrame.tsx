"use client";

import React from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import { ConfirmDeleteOrderDialog } from "@/components/admin/ConfirmDeleteOrderDialog";
import { CloseCashDialog } from "@/components/admin/CloseCashDialog";
import { EarningsPanel } from "@/components/admin/EarningsPanel";
import { EditOrderDialog } from "@/components/admin/EditOrderDialog";
import { useSettingsForm } from "@/components/admin/hooks/useSettingsForm";
import { MenuEditor } from "@/components/admin/MenuEditor";
import { PosOrderDialog } from "@/components/admin/PosOrderDialog";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { TableDialogs } from "@/components/admin/TableDialogs";
import { ThermalTicketDialog } from "@/components/admin/ThermalTicketDialog";
import { WspFeedbackToast } from "@/components/admin/WspSendControls";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import { OfflineBanner } from "@/components/mozo/mozo-ui";
import { SECTION_LABELS, type Panel } from "@/components/panel/shared/usePanel";
import { UndoBanner } from "@/components/UndoBanner";

function PinGate({ panel }: { panel: Panel }) {
  const { pinInput, setPinInput, pinError, setPinError, pinLocked, handleUnlock } = panel.session;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4">
      <form onSubmit={handleUnlock} className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-sheet">
        <div className="flex items-center gap-3">
          <BurgerMoodEmblem className="h-11 w-11" />
          <div>
            <h1 className="text-lg font-extrabold">Sistema de Gestión</h1>
            <p className="text-sm text-ink-soft">Burger Mood · Santo Tomé</p>
          </div>
        </div>
        <label htmlFor="panel-pin" className="mood-label mt-6">
          PIN de acceso
        </label>
        <input
          id="panel-pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pinInput}
          onChange={(e) => {
            setPinInput(e.target.value);
            setPinError(false);
          }}
          className="mood-field font-mono tracking-widest"
        />
        {pinError && <p className="mt-1 text-sm font-semibold text-danger">PIN incorrecto. Probá de nuevo.</p>}
        {pinLocked && (
          <p className="mt-1 text-sm font-semibold text-danger">Demasiados intentos. Esperá unos minutos.</p>
        )}
        <button type="submit" className="mood-btn mt-5 w-full">
          <Lock className="h-4 w-4" />
          Entrar al panel
        </button>
        <Link href="/panel" className="mt-3 block text-center text-sm font-semibold text-ink-soft">
          Volver a las versiones
        </Link>
      </form>
      <ReportProblemDialog open={panel.report.open} onClose={() => panel.setReport({ open: false })} surface="panel" section="Pantalla de PIN" />
      <button type="button" onClick={() => panel.setReport({ open: true })} className="mood-link text-sm">
        ¿No podés entrar? Reportar un problema
      </button>
    </main>
  );
}

/** Carta, Ganancias y Configuración: todavía sin rediseñar, iguales en las cuatro. */
export function ClassicSection({ panel }: { panel: Panel }) {
  const { section, products, categories, settings, state, refresh, session } = panel;
  const onUnauthorized = session.handleUnauthorized;
  const form = useSettingsForm({ settings, categories, active: section === "settings", refresh, onUnauthorized });

  if (panel.isWaiter) return null;
  if (section === "menu") {
    return (
      <MenuEditor
        products={products}
        categories={categories}
        addons={settings.addons ?? []}
        onSaved={() => void refresh()}
        onUnauthorized={onUnauthorized}
      />
    );
  }
  if (section === "earnings") {
    return (
      <EarningsPanel
        orders={state.orders}
        products={products}
        closures={state.cash_closures}
        sessions={state.table_sessions ?? []}
        onRequestCloseCash={() => panel.setCloseCashOpen(true)}
        onPrintOrder={panel.setTicket}
      />
    );
  }
  if (section === "settings") {
    return (
      <SettingsPanel
        form={form}
        settings={settings}
        categories={categories}
        products={products}
        refresh={refresh}
        onUnauthorized={onUnauthorized}
      />
    );
  }
  return null;
}

/** Puerta de PIN, avisos y todos los diálogos. Cada versión pone la estructura adentro. */
export function PanelFrame({ panel, children }: { panel: Panel; children: React.ReactNode }) {
  const { session, orders, products, categories, settings, refresh } = panel;
  const onUnauthorized = session.handleUnauthorized;

  if (session.checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm font-semibold text-ink-soft">Verificando sesión…</p>
      </main>
    );
  }
  if (!session.unlocked) return <PinGate panel={panel} />;

  return (
    <>
      <OfflineBanner offline={panel.offline} />
      {children}

      <div className="fixed bottom-20 left-1/2 z-40 w-[min(32rem,calc(100%-1.5rem))] -translate-x-1/2 space-y-2 empty:hidden lg:bottom-4">
        {orders.tableError && (
          <p role="alert" className="mood-error">
            {orders.tableError}
          </p>
        )}
        <UndoBanner
          message={
            orders.deletedOrderUndo
              ? `Eliminaste la comanda #${orders.deletedOrderUndo.code} (${orders.deletedOrderUndo.customer_name}).`
              : null
          }
          onUndo={() => void orders.handleUndoDeleteOrder()}
          onDismiss={() => orders.setDeletedOrderUndo(null)}
        />
      </div>

      <TableDialogs tables={panel.tables} products={products} settings={settings} />
      <ThermalTicketDialog order={panel.ticket} onClose={() => panel.setTicket(null)} />
      <WspFeedbackToast />
      <ReportProblemDialog
        open={panel.report.open}
        onClose={() => panel.setReport({ open: false })}
        surface="panel"
        section={SECTION_LABELS[panel.section]}
        defaultOrderCode={panel.report.orderCode}
      />
      <PosOrderDialog
        open={panel.posOpen}
        onClose={() => panel.setPosOpen(false)}
        products={products}
        categories={categories}
        settings={settings}
        onOrderCreated={() => void refresh()}
        onUnauthorized={onUnauthorized}
      />
      <EditOrderDialog
        order={panel.editing}
        products={products}
        categories={categories}
        settings={settings}
        onClose={() => panel.setEditing(null)}
        onSaved={() => void refresh()}
        onUnauthorized={onUnauthorized}
      />
      <ConfirmDeleteOrderDialog
        order={panel.deleting}
        onClose={() => panel.setDeleting(null)}
        onDeleted={(snapshot) => {
          panel.setDeleting(null);
          orders.setDeletedOrderUndo(snapshot);
          void refresh();
        }}
        onUnauthorized={onUnauthorized}
      />
      <CloseCashDialog
        open={panel.closeCashOpen}
        cash={orders.cash}
        inFlight={orders.inFlightForClosure}
        products={products}
        onClose={() => panel.setCloseCashOpen(false)}
        onClosed={() => {
          panel.setCloseCashOpen(false);
          panel.setSection("earnings");
          void refresh();
        }}
        onUnauthorized={onUnauthorized}
      />
    </>
  );
}
