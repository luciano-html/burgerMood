"use client";

import { DeveloperCredit } from "@/components/DeveloperCredit";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import { setCardsExpanded, useExpandedCards } from "@/lib/card-expansion";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, Check, ChefHat, Clock, ExternalLink, Lock, ChevronDown, ChevronsDownUp, ChevronsUpDown, Armchair, LifeBuoy, MessageSquareWarning, LogOut, Flag, MapPin, MessageCircle, Pencil, Plus, Printer, Search, Settings, Store, Trash2, TrendingUp, Truck, Undo2, UtensilsCrossed, Wallet } from "lucide-react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import { UndoBanner } from "@/components/UndoBanner";
import { EarningsPanel } from "@/components/admin/EarningsPanel";
import { EditOrderDialog } from "@/components/admin/EditOrderDialog";
import { PosOrderDialog } from "@/components/admin/PosOrderDialog";
import { ThermalTicketDialog } from "@/components/admin/ThermalTicketDialog";
import { CloseCashDialog } from "@/components/admin/CloseCashDialog";
import { TablesPanel } from "@/components/admin/TablesPanel";
import { RoundOrderCard } from "@/components/admin/RoundOrderCard";
import { PAYMENT_LABELS, PaymentChip } from "@/components/admin/status";
import { ORDER_CODE_PREFIX } from "@/lib/brand";
import { isSessionActive } from "@/lib/tables-config";
import { useAppState } from "@/hooks/useAppState";
import { formatARS, formatTimeAR, minutesAgo } from "@/lib/format";
import { buildCustomerWhatsappUrl, buildOnTheWayWhatsappUrl } from "@/lib/whatsapp";
import { wspClick } from "@/lib/wsp-send";
import { WspFeedbackToast, WspModeMenu } from "@/components/admin/WspSendControls";
import type { AppStateSnapshot, DeliveryZone, Order } from "@/types/domain";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { MenuEditor } from "@/components/admin/MenuEditor";
import { ConfirmDeleteOrderDialog } from "@/components/admin/ConfirmDeleteOrderDialog";
import { useAdminSession } from "@/components/admin/hooks/useAdminSession";
import { useOrderActions } from "@/components/admin/hooks/useOrderActions";
import { usePanelOrders } from "@/components/admin/hooks/usePanelOrders";
import { useSettingsForm } from "@/components/admin/hooks/useSettingsForm";
import { useStoreSwitch } from "@/components/admin/hooks/useStoreSwitch";

interface AdminClientProps {
  initialState: AppStateSnapshot;
}

export function AdminClient({ initialState }: AdminClientProps) {
  // El rol lo define el servidor al iniciar sesión; el mozo solo ve Mesas y Pedidos (lectura).
  const session = useAdminSession((role) => setActiveTab(role === "waiter" ? "tables" : "orders"));
  const {
    unlocked,
    isWaiter,
    checkingSession,
    pinInput,
    setPinInput,
    pinError,
    setPinError,
    pinLocked,
    handleUnlock,
    handleLogout,
    handleUnauthorized,
  } = session;
  const { state, setState, refresh } = useAppState(initialState, unlocked);
  const { settings, products, orders, cash_closures, mode } = state;
  const categories = settings.categories ?? [];
  const tableSessions = state.table_sessions ?? [];
  const {
    searchQuery,
    setSearchQuery,
    soundEnabled,
    setSoundEnabled,
    tableError,
    busyOrderCode,
    deletedOrderUndo,
    setDeletedOrderUndo,
    handleServeRound,
    handleOrderStatus,
    handleSetShipping,
    handleToggleWspConfirmed,
    handleConfirmSaleAndSendLink,
    handleUndoDeleteOrder,
    activeOrdersCount,
    pendingQueueMap,
    pendingOrders,
    preparingOrders,
    preparingPatties,
    deliveringOrders,
    readyPickupOrders,
    completedOrders,
    cash,
    inFlightForClosure,
  } = usePanelOrders({ initialState, state, refresh, unlocked, onUnauthorized: handleUnauthorized });

  const [reportDialog, setReportDialog] = useState<{ open: boolean; orderCode?: string }>({
    open: false,
  });
  const [activeTab, setActiveTab] = useState<"orders" | "tables" | "menu" | "earnings" | "settings">(
    "orders"
  );
  const [mobileColumn, setMobileColumn] = useState<
    "pending_wsp" | "preparing" | "delivering" | "completed"
  >("pending_wsp");
  const [ticketOrder, setTicketOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);
  const [closeCashOpen, setCloseCashOpen] = useState(false);
  const [posOpen, setPosOpen] = useState(false);

  const { storeOpen, handleToggleStoreOpen, handleBackToSchedule } = useStoreSwitch({
    settings,
    setState,
    refresh,
    onUnauthorized: handleUnauthorized,
  });
  const settingsForm = useSettingsForm({
    settings,
    categories,
    active: activeTab === "settings",
    refresh,
    onUnauthorized: handleUnauthorized,
  });

  const minZonePrice = useMemo(() => {
    if (settings.delivery_zones?.length) {
      return Math.min(...settings.delivery_zones.map((z) => z.price));
    }
    return settings.delivery_fee;
  }, [settings.delivery_zones, settings.delivery_fee]);

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4 text-ink">
        <p className="text-sm font-semibold text-ink-soft">Verificando sesión...</p>
      </main>
    );
  }

  if (!unlocked) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper px-4 text-ink">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <BurgerMoodEmblem className="h-11 w-11 shrink-0" />
            <div>
              <h1 className="text-lg font-extrabold text-ink">Sistema de Gestión</h1>
              <p className="text-xs text-ink-soft">Burger Mood · Santo Tomé</p>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <label htmlFor="admin-pin-input" className="block text-xs font-bold text-ink-soft">
              PIN de acceso empleado
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-orange-deep" />
              <input
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder="Ingresá el PIN"
                className="w-full rounded-xl border border-line-strong bg-white py-2.5 pl-10 pr-3.5 font-mono text-base tracking-widest text-ink focus:border-line-strong min-h-11 "
              />
            </div>
            {pinError && (
              <p className="text-xs font-semibold text-danger">PIN incorrecto. Probá de nuevo.</p>
            )}
            {pinLocked && (
              <p className="text-xs font-semibold text-danger">
                Demasiados intentos fallidos. Esperá unos minutos y volvé a probar.
              </p>
            )}
          </div>

          <button
            type="submit"
            className="mt-5 w-full rounded-xl bg-orange py-3 text-sm font-extrabold text-ink transition hover:bg-orange-hover min-h-11"
          >
            Entrar al panel
          </button>

          <Link
            href="/"
            className="mt-3 block text-center text-xs font-semibold text-ink-soft hover:text-ink"
          >
            Volver a la tienda del cliente
          </Link>
        </form>
        <button
          type="button"
          onClick={() => setReportDialog({ open: true })}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft underline-offset-2 hover:text-ink hover:underline min-h-11"
        >
          <LifeBuoy className="h-3.5 w-3.5" />
          ¿No podés entrar? Reportar un problema
        </button>
        <DeveloperCredit className="text-center" />
        <ReportProblemDialog
          open={reportDialog.open}
          onClose={() => setReportDialog({ open: false })}
          surface="panel"
          section="Pantalla de PIN"
        />
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Barra superior operativa */}
      <header className="z-30 lg:sticky lg:top-0 border-b border-line bg-surface backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <BurgerMoodEmblem className="h-9 w-9 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-ink sm:text-lg">
                  Burger Mood · {isWaiter ? "Salón" : "Gestión"}
                </h1>
                <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs font-semibold text-ink-soft">
                  {mode === "supabase" ? "En línea" : "Local"}
                </span>
              </div>
              <p className="text-xs text-ink-soft tabular-nums">
                Envíos por zona desde {formatARS(minZonePrice)} · {settings.pickup_address}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isWaiter && (
              <>
            <button
              type="button"
              onClick={handleToggleStoreOpen}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition min-h-11 ${
                storeOpen.open
                  ? "border-done bg-done-tint text-done hover:bg-done-tint"
                  : "border-danger bg-danger-tint text-danger hover:bg-danger-tint"
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  storeOpen.open ? "bg-done" : "bg-danger"
                }`}
              />
              {storeOpen.open ? "Local Abierto" : "Local Cerrado"}
            </button>

            {settings.auto_schedule &&
              (storeOpen.source === "override" ? (
                <button
                  type="button"
                  onClick={handleBackToSchedule}
                  title="Volver a abrir y cerrar según el horario"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-warn bg-warn-tint px-3 py-2 text-xs font-bold text-warn transition hover:bg-warn-tint min-h-11"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Manual hasta {storeOpen.nextChangeAt ? formatTimeAR(storeOpen.nextChangeAt) : "…"} · Volver a automático
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-orange-tint px-3 py-2 text-xs font-bold text-orange-deep">
                  <Clock className="h-3.5 w-3.5" />
                  Automático
                  {storeOpen.nextChangeAt
                    ? ` · ${storeOpen.open ? "cierra" : "abre"} ${formatTimeAR(storeOpen.nextChangeAt)}`
                    : ""}
                </span>
              ))}

            <WspModeMenu />
              </>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? "Silenciar alertas" : "Activar sonido de alertas"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink-soft hover:border-line-strong hover:text-ink min-h-11 min-w-11 justify-center"
            >
              {soundEnabled ? (
                <Bell className="h-4 w-4 text-orange-deep" />
              ) : (
                <BellOff className="h-4 w-4 text-ink-soft" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? "Sonido ON" : "Silencio"}</span>
            </button>

            <button
              type="button"
              onClick={() => setReportDialog({ open: true })}
              aria-label="Reportar un problema"
              title="Reportar un problema"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface p-2 text-xs font-bold text-ink-soft hover:border-line-strong hover:text-ink min-h-11 min-w-11"
            >
              <LifeBuoy className="h-4 w-4" />
              <span className="hidden md:inline">Reportar problema</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="inline-flex items-center justify-center rounded-xl border border-line bg-surface p-2 text-ink-soft hover:border-line-strong hover:text-ink min-h-11 min-w-11"
            >
              <LogOut className="h-4 w-4" />
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-orange-tint px-3 py-2 text-xs font-extrabold text-ink hover:bg-orange-tint min-h-11"
            >
              <ExternalLink className="h-3.5 w-3.5 text-orange-deep" />
              <span>Abrir Tienda</span>
            </Link>
          </div>
        </div>

        {/* Navegación por secciones: Ganancias y Configuración alineadas a la derecha */}
        <div className="mx-auto max-w-[1280px] border-t border-line px-4">
          <nav
            aria-label="Secciones de gestión"
            className="flex w-full flex-wrap items-center gap-1"
          >
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                aria-current={activeTab === "orders" ? "page" : undefined}
                onClick={() => setActiveTab("orders")}
                className={`inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3 text-sm font-bold tabular-nums transition-colors ${
                  activeTab === "orders"
                    ? "border-orange-deep text-ink"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                <ChefHat className="h-4 w-4" />
                Pedidos ({activeOrdersCount})
              </button>
              <button
                type="button"
                aria-current={activeTab === "tables" ? "page" : undefined}
                onClick={() => setActiveTab("tables")}
                className={`inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3 text-sm font-bold tabular-nums transition-colors ${
                  activeTab === "tables"
                    ? "border-orange-deep text-ink"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                <Armchair className="h-4 w-4" />
                Mesas ({tableSessions.filter(isSessionActive).length})
              </button>
              {!isWaiter && (
              <button
                type="button"
                aria-current={activeTab === "menu" ? "page" : undefined}
                onClick={() => setActiveTab("menu")}
                className={`inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3 text-sm font-bold tabular-nums transition-colors ${
                  activeTab === "menu"
                    ? "border-orange-deep text-ink"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                <UtensilsCrossed className="h-4 w-4" />
                Carta y Precios
              </button>
              )}
            </div>

            {!isWaiter && (
              <div className="ml-auto flex flex-wrap items-center gap-1">
              <button
                type="button"
                aria-current={activeTab === "earnings" ? "page" : undefined}
                onClick={() => setActiveTab("earnings")}
                className={`inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3 text-sm font-bold tabular-nums transition-colors ${
                  activeTab === "earnings"
                    ? "border-orange-deep text-ink"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                <TrendingUp className="h-4 w-4" />
                Ganancias
              </button>
              <button
                type="button"
                aria-current={activeTab === "settings" ? "page" : undefined}
                onClick={() => setActiveTab("settings")}
                className={`inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3 text-sm font-bold tabular-nums transition-colors ${
                  activeTab === "settings"
                    ? "border-orange-deep text-ink"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                <Settings className="h-4 w-4" />
                Configuración
              </button>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-5">
        {activeTab === "orders" && (
          <div className="space-y-4">
            {/* Barra operativa de Pedidos (buscador + pedido mostrador) */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-soft" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Buscar #${ORDER_CODE_PREFIX}, cliente, zona o calle…`}
                  className="w-full rounded-xl border border-line-strong bg-surface py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-line-strong min-h-11 "
                />
              </div>

              {!isWaiter && (
                <button
                  type="button"
                  onClick={() => setPosOpen(true)}
                  className="mood-btn min-h-11 text-sm"
                >
                  <Plus className="h-4 w-4" />
                  Pedido mostrador
                </button>
              )}
            </div>

            {tableError && (
              <p role="alert" className="mood-error">
                {tableError}
              </p>
            )}

            <UndoBanner
              message={
                deletedOrderUndo
                  ? `Eliminaste la comanda #${deletedOrderUndo.code} (${deletedOrderUndo.customer_name}).`
                  : null
              }
              onUndo={() => void handleUndoDeleteOrder()}
              onDismiss={() => setDeletedOrderUndo(null)}
            />

            {/* Selector mobile de columna */}
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-line bg-surface p-1 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileColumn("pending_wsp")}
                className={`rounded-lg py-2 text-xs font-bold tabular-nums min-h-11 ${
                  mobileColumn === "pending_wsp"
                    ? "bg-ink text-surface"
                    : "text-ink-soft"
                }`}
              >
                Pend. ({pendingOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileColumn("preparing")}
                className={`rounded-lg py-2 text-xs font-bold tabular-nums min-h-11 ${
                  mobileColumn === "preparing"
                    ? "bg-ink text-surface"
                    : "text-ink-soft"
                }`}
              >
                Cocina ({preparingOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileColumn("delivering")}
                className={`rounded-lg py-2 text-xs font-bold tabular-nums min-h-11 ${
                  mobileColumn === "delivering"
                    ? "bg-ink text-surface"
                    : "text-ink-soft"
                }`}
              >
                Reparto ({deliveringOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setMobileColumn("completed")}
                className={`rounded-lg py-2 text-xs font-bold tabular-nums min-h-11 ${
                  mobileColumn === "completed"
                    ? "bg-ink text-surface"
                    : "text-ink-soft"
                }`}
              >
                Entreg. ({readyPickupOrders.length + completedOrders.length})
              </button>
            </div>

            {/* Tablero 4 columnas */}
            <div className="grid gap-3.5 lg:grid-cols-4">
              {/* Columna 1: Pendiente WSP/MOSTRADOR (FIFO #1..#N) */}
              <section
                className={`rounded-lg border border-line bg-paper p-3 ${
                  mobileColumn !== "pending_wsp" ? "hidden lg:block" : ""
                }`}
              >
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-2">
                  <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink">
                    <span className="h-2 w-2 rounded-full bg-amber" />
                    Pendiente WSP/MOSTRADOR
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <ExpandAllToggle ids={pendingOrders.map((o) => o.id)} />
                    <span className="text-xs font-bold text-ink-soft tabular-nums">
                      {pendingOrders.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 lg:max-h-[65vh] lg:overflow-y-auto lg:pr-1">
                  {pendingOrders.length === 0 ? (
                    <EmptyColumn text="Sin pedidos pendientes." />
                  ) : (
                    pendingOrders.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        transferAlias={settings.transfer_alias}
                        queuePosition={pendingQueueMap.get(order.id)}
                        busy={busyOrderCode === order.code}
                        onToggleWsp={() =>
                          handleToggleWspConfirmed(order.code, !order.wsp_confirmed)
                        }
                        onConfirmSale={() => handleConfirmSaleAndSendLink(order)}
                        zones={settings.delivery_zones}
                        onSetShipping={(shipping) => void handleSetShipping(order.code, shipping)}
                        onAdvance={() => handleOrderStatus(order.code, "preparing")}
                        advanceLabel="Confirmar a cocina"
                        advanceDisabledReason={
                          order.wsp_confirmed ? undefined : "Primero confirmá la venta con el cliente"
                        }
                        onEdit={() => setEditingOrder(order)}
                        onReport={() => setReportDialog({ open: true, orderCode: order.code })}
                        onDelete={() => setDeletingOrder(order)}
                        onPrint={() => setTicketOrder(order)}
                        readOnly={isWaiter}
                      />
                    ))
                  )}
                </div>
              </section>

              {/* Columna 2: En preparación */}
              <section
                className={`rounded-lg border border-line bg-paper p-3 ${
                  mobileColumn !== "preparing" ? "hidden lg:block" : ""
                }`}
              >
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-2">
                  <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink">
                    <span className="h-2 w-2 rounded-full bg-orange-deep" />
                    En preparación
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <ExpandAllToggle ids={preparingOrders.map((o) => o.id)} />
                    {preparingPatties > 0 && (
                      <span className="rounded border border-line-strong bg-orange-tint px-2 py-0.5 text-xs font-extrabold text-orange-deep tabular-nums">
                        {preparingPatties} med. en plancha
                      </span>
                    )}
                    <span className="text-xs font-bold text-ink-soft tabular-nums">
                      {preparingOrders.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 lg:max-h-[65vh] lg:overflow-y-auto lg:pr-1">
                  {preparingOrders.length === 0 ? (
                    <EmptyColumn text="La plancha está libre." />
                  ) : (
                    preparingOrders.map((order) =>
                      order.source === "table" ? (
                      <RoundOrderCard
                        key={order.id}
                        order={order}
                        busy={busyOrderCode === order.code}
                        onServe={isWaiter ? undefined : () => void handleServeRound(order)}
                        onPrint={() => setTicketOrder(order)}
                      />
                      ) : (
                      <OrderCard
                        key={order.id}
                        order={order}
                        transferAlias={settings.transfer_alias}
                        busy={busyOrderCode === order.code}
                        onRevert={() => handleOrderStatus(order.code, "pending_wsp")}
                        revertLabel="Volver a Pendiente WSP/MOSTRADOR"
                        onAdvance={() =>
                          handleOrderStatus(
                            order.code,
                            order.fulfillment_type === "delivery" ? "delivering" : "ready_pickup"
                          )
                        }
                        advanceLabel={
                          order.fulfillment_type === "delivery"
                            ? "Enviar a reparto"
                            : "Por entregar"
                        }
                        onQuickAdvance={
                          order.fulfillment_type === "pickup"
                            ? () => handleOrderStatus(order.code, "completed")
                            : undefined
                        }
                        quickAdvanceLabel={
                          order.fulfillment_type === "pickup" ? "Ya entregado" : undefined
                        }
                        onEdit={() => setEditingOrder(order)}
                        onReport={() => setReportDialog({ open: true, orderCode: order.code })}
                        onDelete={() => setDeletingOrder(order)}
                        onPrint={() => setTicketOrder(order)}
                        readOnly={isWaiter}
                      />
                      )
                    )
                  )}
                </div>
              </section>

              {/* Columna 3: En reparto (exclusiva Delivery) */}
              <section
                className={`rounded-lg border border-line bg-paper p-3 ${
                  mobileColumn !== "delivering" ? "hidden lg:block" : ""
                }`}
              >
                <div className="mb-3 flex items-center justify-between border-b border-line pb-2">
                  <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink">
                    <span className="h-2 w-2 rounded-full bg-info" />
                    En reparto
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <ExpandAllToggle ids={deliveringOrders.map((o) => o.id)} />
                    <span className="text-xs font-bold text-ink-soft tabular-nums">
                      {deliveringOrders.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 lg:max-h-[65vh] lg:overflow-y-auto lg:pr-1">
                  {deliveringOrders.length === 0 ? (
                    <EmptyColumn text="Sin deliveries en viaje." />
                  ) : (
                    deliveringOrders.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        transferAlias={settings.transfer_alias}
                        busy={busyOrderCode === order.code}
                        onRevert={() => handleOrderStatus(order.code, "preparing")}
                        revertLabel="Volver a En preparación"
                        onAdvance={() => handleOrderStatus(order.code, "completed")}
                        advanceLabel="Marcar Entregado"
                        onEdit={() => setEditingOrder(order)}
                        onReport={() => setReportDialog({ open: true, orderCode: order.code })}
                        onDelete={() => setDeletingOrder(order)}
                        onPrint={() => setTicketOrder(order)}
                        readOnly={isWaiter}
                      />
                    ))
                  )}
                </div>
              </section>

              {/* Columna 4: Por entregar en local + Entregado */}
              <section
                className={`rounded-lg border border-line bg-paper p-3 ${
                  mobileColumn !== "completed" ? "hidden lg:block" : ""
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-ink">
                      <span className="h-2 w-2 rounded-full bg-done" />
                      Entregado
                    </h2>
                    <span className="text-xs font-bold text-ink-soft tabular-nums">
                      {completedOrders.length}
                    </span>
                    <ExpandAllToggle ids={[...readyPickupOrders, ...completedOrders].map((o) => o.id)} />
                    {readyPickupOrders.length > 0 && (
                      <span className="rounded border border-warn bg-warn-tint px-1.5 py-0.5 text-xs font-extrabold text-warn tabular-nums">
                        {readyPickupOrders.length} por entregar
                      </span>
                    )}
                  </div>

                  {!isWaiter && <button
                    type="button"
                    disabled={cash.count === 0}
                    onClick={() => setCloseCashOpen(true)}
                    title="Cerrar caja con los pedidos entregados y las mesas cobradas"
                    className="inline-flex items-center gap-1.5 rounded-md bg-orange px-2.5 py-1 text-xs font-extrabold text-ink transition hover:bg-orange-hover disabled:cursor-not-allowed disabled:opacity-45 tabular-nums min-h-11"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Cerrar caja · {formatARS(cash.total)}
                  </button>}
                </div>

                <div className="space-y-3 lg:max-h-[65vh] lg:overflow-y-auto lg:pr-1">
                  {readyPickupOrders.length > 0 && (
                    <div className="space-y-2 rounded-lg border-[3px] border-warn bg-warn-tint p-2.5">
                      <div className="flex items-center justify-between gap-2 border-b border-warn pb-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-warn">
                          <Store className="h-3.5 w-3.5 text-warn" />
                          Por entregar en local
                        </span>
                        <span className="rounded bg-amber px-1.5 py-0.5 font-mono text-xs font-extrabold text-ink tabular-nums">
                          {readyPickupOrders.length}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {readyPickupOrders.map((order) => (
                          <OrderCard
                            key={order.id}
                            order={order}
                            transferAlias={settings.transfer_alias}
                            busy={busyOrderCode === order.code}
                            onRevert={() => handleOrderStatus(order.code, "preparing")}
                            revertLabel="Volver a En preparación"
                            onAdvance={() => handleOrderStatus(order.code, "completed")}
                            advanceLabel="Marcar Entregado"
                            onEdit={() => setEditingOrder(order)}
                            onReport={() => setReportDialog({ open: true, orderCode: order.code })}
                            onDelete={() => setDeletingOrder(order)}
                            onPrint={() => setTicketOrder(order)}
                            readOnly={isWaiter}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {readyPickupOrders.length > 0 && (
                    <div className="flex items-center justify-between border-t border-line pt-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-done">
                        Entregados
                      </span>
                      <span className="text-xs font-bold text-ink-soft tabular-nums">
                        {completedOrders.length}
                      </span>
                    </div>
                  )}

                  {completedOrders.length === 0 ? (
                    <EmptyColumn
                      text={
                        readyPickupOrders.length > 0
                          ? "Todavía no hay pedidos entregados para cerrar caja."
                          : "Sin pedidos entregados pendientes de cierre."
                      }
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {completedOrders.map((order) => (
                        <OrderCard
                          key={order.id}
                          order={order}
                          transferAlias={settings.transfer_alias}
                          busy={busyOrderCode === order.code}
                          onRevert={() =>
                            handleOrderStatus(
                              order.code,
                              order.fulfillment_type === "pickup" ? "ready_pickup" : "delivering"
                            )
                          }
                          revertLabel={
                            order.fulfillment_type === "pickup"
                              ? "Volver a Por entregar en local"
                              : "Volver a En reparto"
                          }
                          onEdit={() => setEditingOrder(order)}
                          onReport={() => setReportDialog({ open: true, orderCode: order.code })}
                          onDelete={() => setDeletingOrder(order)}
                          onPrint={() => setTicketOrder(order)}
                          readOnly={isWaiter}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {activeTab === "tables" && (
          <TablesPanel
            settings={settings}
            sessions={tableSessions}
            orders={orders}
            products={products}
            onRefresh={refresh}
            onUnauthorized={handleUnauthorized}
          />
        )}

        {activeTab === "menu" && (
          <MenuEditor
            products={products}
            categories={categories}
            addons={settings.addons ?? []}
            onSaved={() => void refresh()}
            onUnauthorized={handleUnauthorized}
          />
        )}

        {activeTab === "earnings" && (
          <EarningsPanel
            orders={orders}
            products={products}
            closures={cash_closures}
            sessions={tableSessions}
            onRequestCloseCash={() => setCloseCashOpen(true)}
            onPrintOrder={(ord) => setTicketOrder(ord)}
          />
        )}

        {activeTab === "settings" && (
          <SettingsPanel
            form={settingsForm}
            settings={settings}
            categories={categories}
            products={products}
            refresh={refresh}
            onUnauthorized={handleUnauthorized}
          />
        )}

        <footer className="mt-10 border-t border-line pt-4 text-center">
          <DeveloperCredit />
        </footer>
      </main>

      <ThermalTicketDialog order={ticketOrder} onClose={() => setTicketOrder(null)} />

      <WspFeedbackToast />

      <ReportProblemDialog
        open={reportDialog.open}
        onClose={() => setReportDialog({ open: false })}
        surface="panel"
        section={
          { orders: "Pedidos", tables: "Mesas", menu: "Carta y Precios", earnings: "Ganancias", settings: "Configuración" }[
            activeTab
          ]
        }
        defaultOrderCode={reportDialog.orderCode}
      />

      <PosOrderDialog
        open={posOpen}
        onClose={() => setPosOpen(false)}
        products={products}
        categories={categories}
        settings={settings}
        onOrderCreated={() => void refresh()}
        onUnauthorized={handleUnauthorized}
      />

      <EditOrderDialog
        order={editingOrder}
        products={products}
        categories={categories}
        settings={settings}
        onClose={() => setEditingOrder(null)}
        onSaved={() => void refresh()}
        onUnauthorized={handleUnauthorized}
      />

      <ConfirmDeleteOrderDialog
        order={deletingOrder}
        onClose={() => setDeletingOrder(null)}
        onDeleted={(deletedSnapshot) => {
          setDeletingOrder(null);
          setDeletedOrderUndo(deletedSnapshot);
          void refresh();
        }}
        onUnauthorized={handleUnauthorized}
      />

      <CloseCashDialog
        open={closeCashOpen}
        cash={cash}
        inFlight={inFlightForClosure}
        products={products}
        onClose={() => setCloseCashOpen(false)}
        onClosed={() => {
          setCloseCashOpen(false);
          setActiveTab("earnings");
          void refresh();
        }}
        onUnauthorized={handleUnauthorized}
      />
    </div>
  );
}

function EmptyColumn({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-paper p-5 text-center text-xs leading-relaxed text-ink-soft">
      {text}
    </div>
  );
}

/** "Expandir todas / Contraer todas" en el título de cada columna del tablero. */
function ExpandAllToggle({ ids }: { ids: string[] }) {
  const expandedCards = useExpandedCards();
  if (ids.length === 0) return null;
  const allExpanded = ids.every((id) => expandedCards.has(id));
  return (
    <button
      type="button"
      onClick={() => setCardsExpanded(ids, !allExpanded)}
      title={allExpanded ? "Contraer todas las tarjetas" : "Expandir todas las tarjetas"}
      aria-label={allExpanded ? "Contraer todas las tarjetas de la columna" : "Expandir todas las tarjetas de la columna"}
      className="inline-flex items-center gap-1 rounded-md border border-line px-1.5 py-0.5 text-xs font-bold text-ink-soft transition hover:border-line-strong hover:text-ink min-h-11 min-w-11 justify-center"
    >
      {allExpanded ? <ChevronsDownUp className="h-3 w-3" /> : <ChevronsUpDown className="h-3 w-3" />}
      {allExpanded ? "Contraer" : "Expandir"}
    </button>
  );
}

function OrderCard({
  order,
  transferAlias,
  queuePosition,
  busy,
  onToggleWsp,
  onConfirmSale,
  zones,
  onSetShipping,
  advanceDisabledReason,
  onRevert,
  revertLabel,
  onAdvance,
  advanceLabel,
  onQuickAdvance,
  quickAdvanceLabel,
  onEdit,
  onDelete,
  onPrint,
  onReport,
  readOnly,
}: {
  readOnly?: boolean;
  order: Order;
  /** Alias de transferencia: se agrega a los mensajes de WhatsApp si el cliente paga por transferencia. */
  transferAlias?: string;
  queuePosition?: number;
  busy: boolean;
  onToggleWsp?: () => void;
  onConfirmSale?: () => void;
  /** Zonas de envío del local: el empleado fija el envío antes de pedir la confirmación. */
  zones?: DeliveryZone[];
  onSetShipping?: (shipping: { zoneId: string } | { manualFee: number }) => void;
  advanceDisabledReason?: string;
  onRevert?: () => void;
  revertLabel?: string;
  onAdvance?: () => void;
  advanceLabel?: string;
  onQuickAdvance?: () => void;
  quickAdvanceLabel?: string;
  onEdit: () => void;
  onDelete: () => void;
  onPrint: () => void;
  onReport?: () => void;
}) {
  const isWspFlow = Boolean(onToggleWsp);
  const {
    hasPhone,
    manualShipping,
    setManualShipping,
    onTheWaySent,
    setOnTheWaySent,
    trackingSent,
    setTrackingSent,
    canNotifyOnTheWay,
    shippingPending,
    needsShippingStep,
    waitTone,
    orderPatties,
    cashChange,
    fresh,
    hasComments,
    itemsSummary,
    confirmLabel,
  } = useOrderActions(order, { isWspFlow, canSetShipping: Boolean(onSetShipping) });

  const expandedCards = useExpandedCards();
  const expanded = expandedCards.has(order.id);
  const toggleExpanded = () => setCardsExpanded([order.id], !expanded);
  const bodyId = `order-body-${order.id}`;
  /** Próximo paso, visible con la tarjeta contraída: la operación sigue siendo de un toque. */
  const renderPrimaryAction = () => {
    if (isWspFlow && !order.wsp_confirmed) {
      if (needsShippingStep) {
        return (
          <button
            type="button"
            onClick={() => setCardsExpanded([order.id], true)}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-orange-deep bg-orange-tint px-3 py-2 text-xs font-extrabold text-orange-deep transition hover:bg-orange-tint"
          >
            <MapPin className="h-4 w-4" />
            Elegir zona de envío
          </button>
        );
      }
      if (hasPhone) {
        // Con la tarjeta contraída, los mensajes de WhatsApp van como hipervínculo verde (igual que "Avisar al cliente").
        return (
          <button
            type="button"
            disabled={busy}
            onClick={onConfirmSale ?? onToggleWsp}
            className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-orange-deep underline underline-offset-2 hover:text-orange-deep-hover disabled:opacity-50 min-h-11"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {confirmLabel}
          </button>
        );
      }
      return (
        <button
          type="button"
          disabled={busy}
          onClick={onConfirmSale ?? onToggleWsp}
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-danger bg-danger-tint px-3 py-2 text-xs font-extrabold text-danger transition hover:bg-danger-tint disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          {confirmLabel}
        </button>
      );
    }
    if ((onAdvance && advanceLabel && !advanceDisabledReason) || (onQuickAdvance && quickAdvanceLabel)) {
      return (
        <div className="flex gap-2">
          {onAdvance && advanceLabel && !advanceDisabledReason && (
            <button
              type="button"
              disabled={busy}
              onClick={onAdvance}
              className="min-h-[44px] flex-1 rounded-xl bg-orange px-3 py-2 text-xs font-extrabold text-ink transition hover:bg-orange-hover disabled:opacity-60"
            >
              {advanceLabel}
            </button>
          )}
          {onQuickAdvance && quickAdvanceLabel && (
            <button
              type="button"
              disabled={busy}
              onClick={onQuickAdvance}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-done bg-done-tint px-3 py-2 text-xs font-extrabold text-done transition hover:bg-done-tint disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {quickAdvanceLabel}
            </button>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <article
      className={`rounded-lg bg-surface p-3 ${fresh ? "cb-fresh" : ""} ${
        isWspFlow
          ? order.wsp_confirmed
            ? "border-[3px] border-done"
            : "border-[3px] border-danger"
          : "border border-line"
      }`}
    >
      {/* Resumen (siempre visible): tocarlo despliega u oculta el detalle */}
      <button
        type="button"
        onClick={toggleExpanded}
        aria-expanded={expanded}
        aria-controls={bodyId}
        className="block w-full rounded-md text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink min-h-11"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {queuePosition !== undefined && (
              <span
                title={`Llegada #${queuePosition} en fila`}
                className="inline-flex items-center rounded bg-amber px-1.5 py-0.5 font-mono text-xs font-extrabold text-ink tabular-nums"
              >
                #{queuePosition}
              </span>
            )}
            <span className="font-mono text-sm font-extrabold text-orange-deep tabular-nums">#{order.code}</span>
            <span className="min-w-0 truncate text-sm font-bold text-ink">{order.customer_name}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className={`text-xs tabular-nums ${waitTone}`}>{minutesAgo(order.created_at)}</span>
            <ChevronDown
              className={`h-4 w-4 text-orange-deep transition-transform ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1 rounded border border-line bg-paper px-1.5 py-0.5 font-semibold text-ink-soft">
            {order.fulfillment_type === "delivery" ? (
              <>
                <Truck className="h-3 w-3 text-orange-deep" />
                Delivery
              </>
            ) : (
              <>
                <Store className="h-3 w-3 text-orange-deep" />
                Retiro
              </>
            )}
          </span>
          {order.fulfillment_type === "delivery" &&
            (shippingPending ? (
              <span className="font-bold text-orange-deep">Envío a confirmar</span>
            ) : (
              <span className="font-semibold text-orange-deep">
                {order.delivery_zone_name ?? "Envío"} · {formatARS(order.delivery_fee)}
              </span>
            ))}
          {orderPatties > 0 && (
            <span className="rounded border border-line bg-paper px-1.5 py-0.5 font-bold text-orange-deep tabular-nums">
              {orderPatties} med.
            </span>
          )}
          {!hasPhone && (
            <span className="rounded border border-line-strong bg-orange-tint px-1.5 py-0.5 text-xs font-bold uppercase text-orange-deep">
              Local
            </span>
          )}
        </div>

        <p className="mt-1 line-clamp-1 text-xs text-ink">{itemsSummary}</p>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          {hasComments ? (
            <span className="inline-flex items-center gap-1 font-bold text-warn">
              <MessageSquareWarning className="h-3.5 w-3.5" />
              Tiene comentarios
            </span>
          ) : (
            <span />
          )}
          <span className="ml-auto shrink-0">
            <PaymentChip method={order.payment_method} />{" "}
            <span className="font-extrabold text-orange-deep">{formatARS(order.total)}</span>
          </span>
        </div>
      </button>

      {!readOnly && !expanded && isWspFlow && order.wsp_confirmed && order.source === "pos" && hasPhone && (() => {
        // Mostrador: nunca recibió el pedido por la web, así que se le manda la confirmación completa.
        // En pedidos web el cliente ya fue avisado al enviar el seguimiento, por eso no hay link acá.
        const url = buildCustomerWhatsappUrl(order, { confirmed: true, transferAlias });
        return (
          <div className="mt-2 flex">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                wspClick(e, url, order.customer_name);
                setTrackingSent(true);
              }}
              className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-orange-deep underline underline-offset-2 hover:text-orange-deep-hover min-h-11"
            >
              {trackingSent ? <Check className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}
              {trackingSent ? "Cliente avisado · avisar de nuevo" : "Avisar al cliente"}
            </a>
          </div>
        );
      })()}

      {!readOnly && !expanded && canNotifyOnTheWay && (
        <div className="mt-2 flex">
          <a
            href={buildOnTheWayWhatsappUrl(order)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              wspClick(e, buildOnTheWayWhatsappUrl(order), order.customer_name);
              setOnTheWaySent(true);
            }}
            className="inline-flex items-center gap-1.5 py-1 text-xs font-bold text-orange-deep underline underline-offset-2 hover:text-orange-deep-hover min-h-11"
          >
            {onTheWaySent ? <Check className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}
            {onTheWaySent ? "Cliente avisado · avisar de nuevo" : "Avisar al cliente"}
          </a>
        </div>
      )}

      {!readOnly && !expanded && <div className="mt-2.5">{renderPrimaryAction()}</div>}

      {expanded && (
        <div id={bodyId}>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatTimeAR(order.created_at)}
              </span>
              {hasPhone && <span>{order.customer_phone}</span>}
              {!readOnly && hasPhone && !isWspFlow && (
                <a
                  href={buildCustomerWhatsappUrl(order, { transferAlias })}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => wspClick(e, buildCustomerWhatsappUrl(order, { transferAlias }), order.customer_name)}
                  title={`Abrir WhatsApp con ${order.customer_name}`}
                  aria-label={`Abrir chat de WhatsApp con ${order.customer_name}`}
                  className="inline-flex items-center gap-1 rounded border border-done bg-done-tint px-2 py-0.5 text-xs font-bold text-done transition hover:bg-done-tint min-h-11"
                >
                  <MessageCircle className="h-3 w-3" />
                  WSP
                </a>
              )}
            </div>
            {!readOnly && <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={busy}
                onClick={onEdit}
                title={`Editar pedido ${order.code}`}
                aria-label={`Editar pedido ${order.code}`}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-paper px-2 py-1 text-xs font-bold text-ink-soft transition hover:border-line-strong hover:text-ink disabled:opacity-50 min-h-11"
              >
                <Pencil className="h-3 w-3 text-orange-deep" />
                Editar
              </button>
              {onReport && (
                <button
                  type="button"
                  onClick={onReport}
                  title={`Reportar un problema con el pedido ${order.code}`}
                  aria-label={`Reportar un problema con el pedido ${order.code}`}
                  className="inline-flex items-center justify-center rounded-md border border-line bg-paper p-1 text-ink-soft transition hover:border-line-strong hover:text-ink min-h-11 min-w-11"
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={onDelete}
                title={`Eliminar pedido ${order.code}`}
                aria-label={`Eliminar pedido ${order.code}`}
                className="inline-flex items-center justify-center rounded-md border border-line bg-paper p-1 text-ink-soft transition hover:border-danger hover:text-danger disabled:opacity-50 min-h-11 min-w-11"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>}
          </div>

        {/* Dirección y Zona de envío visibles en todos los estados */}
        {order.fulfillment_type === "delivery" ? (
          <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-line-strong bg-orange-tint px-2.5 py-2 text-xs">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-deep" />
            <div className="min-w-0">
              {order.delivery_zone_name && (
                <p className="text-xs font-extrabold text-orange-deep">
                  Zona: {order.delivery_zone_name} ({formatARS(order.delivery_fee)})
                </p>
              )}
              <p className="font-bold text-ink">
                {order.address?.trim() || "Sin dirección cargada — tocá Editar"}
              </p>
              {order.address_notes?.trim() ? (
                <p className="mt-0.5 text-xs text-ink-soft">
                  Ref: {order.address_notes.trim()}
                </p>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink-soft">
            <Store className="h-3.5 w-3.5 shrink-0 text-orange-deep" />
            <span>Retira en local / mostrador</span>
          </div>
        )}

        {/* Ítems y comentarios destacados */}
        <ul className="mt-2.5 space-y-2 border-t border-line pt-2.5">
          {order.items.map((item, idx) => (
            <li key={`${item.productId}-${idx}`} className="text-xs">
              <div className="flex items-baseline justify-between gap-2 font-bold text-ink tabular-nums">
                <span>
                  {item.quantity}x {item.name}{" "}
                  {!item.combo_items?.length && item.patties > 0 && (
                    <span className="text-orange-deep">({item.variantLabel})</span>
                  )}
                </span>
                <span className="tabular-nums text-ink-soft">
                  {formatARS(item.unitPrice * item.quantity)}
                </span>
              </div>
              {item.combo_items?.length ? (
                <p className="mt-0.5 text-xs text-ink-soft tabular-nums">
                  {item.combo_items
                    .map(
                      (sub) =>
                        `${sub.quantity * item.quantity}x ${sub.name}${sub.patties > 0 ? ` (${sub.variantLabel})` : ""}`
                    )
                    .join(" + ")}
                </p>
              ) : null}
              {item.comment.trim() && (
                <p className="mt-1 rounded-lg border border-warn bg-warn-tint px-2.5 py-1 text-xs font-semibold text-warn">
                  Comentario: {item.comment.trim()}
                </p>
              )}
            </li>
          ))}
        </ul>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-xs tabular-nums">
          <span className="font-semibold text-ink-soft">
            {cashChange > 0 && order.cash_tendered
              ? `Efectivo (paga ${formatARS(order.cash_tendered)} · Vuelto ${formatARS(cashChange)})`
              : PAYMENT_LABELS[order.payment_method]}
          </span>
          <span className="shrink-0 text-sm font-extrabold text-orange-deep">{formatARS(order.total)}</span>
        </div>

        {!readOnly && isWspFlow && (
          <div
            className={`mt-3 rounded-lg border p-2.5 ${
              order.wsp_confirmed
                ? "border-done bg-done-tint"
                : "border-danger bg-danger-tint"
            }`}
          >
            <p className="mb-2 flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wide">
              {order.wsp_confirmed ? (
                <>
                  <span className="inline-flex items-center gap-1 text-done">
                    <Check className="h-3.5 w-3.5" />
                    Venta concretada · Seguimiento enviado
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onToggleWsp}
                    className="text-xs font-bold normal-case text-ink-soft underline-offset-2 hover:text-ink hover:underline disabled:opacity-50 min-h-11"
                  >
                    Desmarcar
                  </button>
                </>
              ) : (
                <span className="text-danger">Esperando confirmación y comprobante del cliente</span>
              )}
            </p>

            <div className="space-y-2">
              {needsShippingStep && (
                <div className="rounded-lg border border-orange-deep bg-orange-tint p-2">
                  <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-orange-deep">
                    Elegir zona de envío
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value=""
                      disabled={busy}
                      onChange={(e) => {
                        if (e.target.value) onSetShipping?.({ zoneId: e.target.value });
                      }}
                      aria-label="Zona de envío"
                      className="min-w-0 flex-1 basis-40 rounded-lg border border-line-strong bg-white px-2 py-1.5 text-xs font-bold text-ink focus:border-line-strong  disabled:opacity-50 min-h-11"
                    >
                      <option value="">Elegir zona…</option>
                      {(zones ?? []).map((zone) => (
                        <option key={zone.id} value={zone.id}>
                          {zone.name} · {formatARS(zone.price)}
                        </option>
                      ))}
                    </select>
                    <form
                      className="flex flex-1 basis-40 items-center gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const amount = Number(manualShipping.replace(/\D/g, ""));
                        if (manualShipping.trim() === "" || !Number.isFinite(amount)) return;
                        onSetShipping?.({ manualFee: amount });
                        setManualShipping("");
                      }}
                    >
                      <input
                        value={manualShipping}
                        onChange={(e) => setManualShipping(e.target.value)}
                        inputMode="numeric"
                        placeholder="Otro monto ($)"
                        aria-label="Monto de envío manual"
                        className="min-w-0 flex-1 rounded-lg border border-line-strong bg-white px-2 py-1.5 text-xs text-ink placeholder:text-ink-muted min-h-11"
                      />
                      <button
                        type="submit"
                        disabled={busy || manualShipping.trim() === ""}
                        className="rounded-lg border border-orange-deep px-2.5 py-1.5 text-xs font-extrabold text-orange-deep disabled:opacity-40 min-h-11"
                      >
                        Fijar
                      </button>
                    </form>
                  </div>
                </div>
              )}
              {hasPhone && order.wsp_confirmed ? (
                <a
                  href={buildCustomerWhatsappUrl(order, { confirmed: true, trackingOnly: true })}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) =>
                    wspClick(e, buildCustomerWhatsappUrl(order, { confirmed: true, trackingOnly: true }), order.customer_name)
                  }
                  className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-done bg-done px-3 py-2 text-xs font-extrabold text-white transition hover:bg-done"
                >
                  <Check className="h-4 w-4" />
                  Reenviar link de seguimiento
                </a>
              ) : (
                <button
                  type="button"
                  disabled={busy || needsShippingStep}
                  onClick={order.wsp_confirmed ? undefined : (onConfirmSale ?? onToggleWsp)}
                  className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition disabled:opacity-50 ${
                    order.wsp_confirmed
                      ? "border-done bg-done text-white"
                      : "border-danger bg-danger-tint text-danger hover:bg-danger-tint"
                  }`}
                >
                  <Check className="h-4 w-4" />
                  {order.wsp_confirmed ? "Venta confirmada" : confirmLabel}
                </button>
              )}
            </div>
          </div>
        )}

        {!readOnly && canNotifyOnTheWay && (
          <a
            href={buildOnTheWayWhatsappUrl(order)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              wspClick(e, buildOnTheWayWhatsappUrl(order), order.customer_name);
              setOnTheWaySent(true);
            }}
            className={`mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
              onTheWaySent
                ? "border-done bg-done-tint text-done hover:bg-done-tint"
                : "border-done bg-transparent text-done hover:bg-done-tint"
            }`}
          >
            {onTheWaySent ? <Check className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
            {onTheWaySent ? "Aviso enviado · reenviar" : "Avisar por WSP que salió el cadete"}
          </a>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {!readOnly && onRevert && revertLabel && (
            <button
              type="button"
              disabled={busy}
              onClick={onRevert}
              title={revertLabel}
              aria-label={revertLabel}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-paper px-2.5 py-2 text-xs font-bold text-ink-soft transition hover:border-line-strong hover:text-ink disabled:opacity-50 min-h-11"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Atrás</span>
            </button>
          )}

          {!readOnly && onAdvance && advanceLabel && (
            <button
              type="button"
              disabled={busy || Boolean(advanceDisabledReason)}
              onClick={onAdvance}
              title={advanceDisabledReason}
              className="min-h-[44px] flex-1 rounded-xl bg-orange px-3 py-2 text-xs font-extrabold text-ink transition hover:bg-orange-hover disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-soft disabled:opacity-70"
            >
              {advanceLabel}
            </button>
          )}

          {!readOnly && onQuickAdvance && quickAdvanceLabel && (
            <button
              type="button"
              disabled={busy}
              onClick={onQuickAdvance}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-done bg-done-tint px-3 py-2 text-xs font-extrabold text-done transition hover:bg-done-tint disabled:opacity-50 min-h-11"
            >
              <Check className="h-3.5 w-3.5" />
              {quickAdvanceLabel}
            </button>
          )}

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-orange-tint px-3 py-2 text-xs font-bold text-ink transition hover:bg-orange-tint min-h-11"
          >
            <Printer className="h-3.5 w-3.5 text-orange-deep" />
            Comanda
          </button>
        </div>
        {!readOnly && advanceDisabledReason && (
          <p className="mt-1.5 text-xs font-semibold text-ink-soft">
            {advanceDisabledReason}.
          </p>
        )}
        </div>
      )}
    </article>
  );
}

