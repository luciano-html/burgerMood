"use client";

import { ErrorReportsPanel } from "@/components/admin/ErrorReportsPanel";
import { ArrowDown, ArrowUp, Check, FolderPlus, Plus, SlidersHorizontal, Trash2, Truck } from "lucide-react";
import { UndoBanner } from "@/components/UndoBanner";
import { AddonsEditor, TablesEditor } from "@/components/admin/ConfigEditors";
import { WaitersEditor } from "@/components/admin/WaitersEditor";
import { DAY_NAMES, suggestScheduleLabel } from "@/lib/store-schedule";
import { SectionIndex } from "@/components/admin/SectionIndex";
import type { CategoryConfig, CategoryPricingMode, Product, StoreSettings } from "@/types/domain";
import type { SettingsForm } from "@/components/admin/hooks/useSettingsForm";

interface SettingsPanelProps {
  form: SettingsForm;
  settings: StoreSettings;
  categories: CategoryConfig[];
  products: Product[];
  refresh: () => Promise<void>;
  onUnauthorized: () => void;
}

export function SettingsPanel({ form, settings, categories, products, refresh, onUnauthorized }: SettingsPanelProps) {
  const {
    settingsDirtyRef,
    whatsappInput,
    setWhatsappInput,
    aliasInput,
    setAliasInput,
    pickupInput,
    setPickupInput,
    burgersTitleInput,
    setBurgersTitleInput,
    scheduleInput,
    setScheduleInput,
    closedMessageInput,
    setClosedMessageInput,
    autoScheduleInput,
    setAutoScheduleInput,
    weeklyInput,
    setWeeklyInput,
    pinConfigInput,
    setPinConfigInput,
    settingsSaved,
    settingsError,
    zonesDraft,
    newZoneName,
    setNewZoneName,
    newZonePrice,
    setNewZonePrice,
    zonesBusy,
    zonesSaved,
    zonesError,
    deletedZoneUndo,
    setDeletedZoneUndo,
    newCatName,
    setNewCatName,
    newCatMode,
    setNewCatMode,
    catBusy,
    catError,
    confirmDeleteCatId,
    setConfirmDeleteCatId,
    deletedCatUndo,
    setDeletedCatUndo,
    persistZonesList,
    handleUpdateZoneField,
    handleMoveZone,
    handleRemoveZone,
    handleUndoDeleteZone,
    handleAddZone,
    handleSaveSettings,
    handleCreateCategory,
    handleMoveCategory,
    handleDeleteCategory,
    handleUndoDeleteCategory,
  } = form;
  return (
          <div className="mx-auto max-w-2xl space-y-5 pl-5 lg:max-w-4xl lg:pl-48">
            <SectionIndex
              ariaLabel="Secciones de configuración"
              items={[
                { id: "cfg-reportes", label: "Reportes de problemas" },
                { id: "cfg-zonas", label: "Zonas y valores de envío" },
                { id: "cfg-local", label: "Configuración del local" },
                { id: "cfg-categorias", label: "Categorías de la carta" },
                { id: "cfg-agregados", label: "Agregados" },
                { id: "cfg-mesas", label: "Mesas" },
                { id: "cfg-mozo", label: "Mozos" },
              ]}
            />
            <div id="cfg-reportes">
              <ErrorReportsPanel onUnauthorized={onUnauthorized} />
            </div>
            {/* Gestor editable de Zonas y Valores de Envío */}
            <section id="cfg-zonas" className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-orange-deep" />
                  <div>
                    <h2 className="text-lg font-extrabold text-ink">
                      Zonas y tarifas de envío
                    </h2>
                    <p className="text-xs text-ink-soft">
                      Aparecen en el checkout del cliente y en la carga rápida del gestor.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <UndoBanner
                  message={
                    deletedZoneUndo
                      ? `Quitaste la zona "${deletedZoneUndo.zone.name}".`
                      : null
                  }
                  onUndo={handleUndoDeleteZone}
                  onDismiss={() => setDeletedZoneUndo(null)}
                />

                <div className="space-y-2">
                  {zonesDraft.map((zone, index) => (
                    <div
                      key={zone.id}
                      className="grid items-center gap-2 rounded-xl border border-line bg-paper p-2.5 sm:grid-cols-[auto,1fr,130px,auto]"
                    >
                      <div className="flex items-center gap-1 sm:flex-col">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMoveZone(index, -1)}
                          aria-label={`Subir ${zone.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded border border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === zonesDraft.length - 1}
                          onClick={() => handleMoveZone(index, 1)}
                          aria-label={`Bajar ${zone.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded border border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        aria-label={`Nombre de zona ${index + 1}`}
                        value={zone.name}
                        onChange={(e) => handleUpdateZoneField(index, "name", e.target.value)}
                        placeholder="Nombre de la zona"
                        className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-xs font-bold text-ink focus:border-line-strong min-h-11 "
                      />

                      <input
                        type="number"
                        aria-label={`Precio de zona ${zone.name}`}
                        min={0}
                        step="any"
                        value={zone.priceInput}
                        onChange={(e) =>
                          handleUpdateZoneField(index, "priceInput", e.target.value)
                        }
                        placeholder="0"
                        className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 font-mono text-xs font-extrabold text-orange-deep focus:border-line-strong  tabular-nums min-h-11"
                      />

                      <button
                        type="button"
                        disabled={zonesDraft.length <= 1}
                        onClick={() => handleRemoveZone(index)}
                        aria-label={`Eliminar zona ${zone.name}`}
                        className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-ink-soft transition hover:border-danger hover:text-danger disabled:opacity-30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Agregar nueva zona */}
                <div className="grid gap-2 border-t border-line pt-3 sm:grid-cols-[1fr,130px,auto]">
                  <input
                    type="text"
                    maxLength={60}
                    value={newZoneName}
                    onChange={(e) => setNewZoneName(e.target.value)}
                    placeholder="Nueva zona (ej: Santa Fe Sur)"
                    className="rounded-xl border border-line-strong bg-white px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-line-strong min-h-11 "
                  />
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={newZonePrice}
                    onChange={(e) => setNewZonePrice(e.target.value)}
                    placeholder="Precio ARS"
                    className="rounded-xl border border-line-strong bg-white px-3 py-2 font-mono text-xs font-bold text-orange-deep placeholder:text-ink-muted focus:border-line-strong  tabular-nums min-h-11"
                  />
                  <button
                    type="button"
                    disabled={!newZoneName.trim() || zonesBusy}
                    onClick={handleAddZone}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-line-strong bg-sunken px-3.5 py-2 text-xs font-extrabold text-ink hover:bg-orange hover:text-ink hover:border-line-strong disabled:opacity-45 min-h-11"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar zona
                  </button>
                </div>

                {zonesError && (
                  <p className="rounded-xl border border-danger bg-danger-tint p-3 text-xs font-semibold text-danger">
                    {zonesError}
                  </p>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={zonesBusy}
                    onClick={() => void persistZonesList(zonesDraft)}
                    className="rounded-xl bg-orange px-4 py-2.5 text-xs font-extrabold text-ink hover:bg-orange-hover disabled:opacity-50 min-h-11"
                  >
                    {zonesBusy ? "Guardando zonas..." : "Guardar zonas de envío"}
                  </button>
                  {zonesSaved && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-done">
                      <Check className="h-4 w-4" />
                      Zonas actualizadas
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Configuración general del local */}
            <section id="cfg-local" className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center gap-2 border-b border-line pb-3">
                <SlidersHorizontal className="h-5 w-5 text-orange-deep" />
                <h2 className="text-lg font-extrabold text-ink">
                  Configuración del local
                </h2>
              </div>

              <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="cfg-burgers-title"
                      className="mb-1 block text-xs font-bold text-ink-soft"
                    >
                      Título de sección Hamburguesas en tienda
                    </label>
                    <input
                      id="cfg-burgers-title"
                      type="text"
                      maxLength={60}
                      value={burgersTitleInput}
                      onChange={(e) => {
                        settingsDirtyRef.current = true;
                        setBurgersTitleInput(e.target.value);
                      }}
                      placeholder="Ej: Hamburguesas"
                      className="w-full rounded-xl border border-line-strong bg-white px-3.5 py-2.5 text-sm text-ink focus:border-line-strong min-h-11 "
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cfg-wsp"
                      className="mb-1 block text-xs font-bold text-ink-soft"
                    >
                      Número WhatsApp receptor (sin +)
                    </label>
                    <input
                      id="cfg-wsp"
                      type="text"
                      value={whatsappInput}
                      onChange={(e) => {
                        settingsDirtyRef.current = true;
                        setWhatsappInput(e.target.value);
                      }}
                      className="w-full rounded-xl border border-line-strong bg-white px-3.5 py-2.5 font-mono text-sm text-ink focus:border-line-strong min-h-11 "
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cfg-alias"
                      className="mb-1 block text-xs font-bold text-ink-soft"
                    >
                      Alias de Transferencia
                    </label>
                    <input
                      id="cfg-alias"
                      type="text"
                      value={aliasInput}
                      onChange={(e) => {
                        settingsDirtyRef.current = true;
                        setAliasInput(e.target.value);
                      }}
                      className="w-full rounded-xl border border-line-strong bg-white px-3.5 py-2.5 font-mono text-sm text-ink focus:border-line-strong min-h-11 "
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="cfg-pickup"
                    className="mb-1 block text-xs font-bold text-ink-soft"
                  >
                    Dirección del local (cabecera de tienda y retiro)
                  </label>
                  <input
                    id="cfg-pickup"
                    type="text"
                    value={pickupInput}
                    onChange={(e) => {
                      settingsDirtyRef.current = true;
                      setPickupInput(e.target.value);
                    }}
                    className="w-full rounded-xl border border-line-strong bg-white px-3.5 py-2.5 text-sm text-ink focus:border-line-strong min-h-11 "
                  />
                </div>

                <div>
                  <label
                    htmlFor="cfg-schedule"
                    className="mb-1 block text-xs font-bold text-ink-soft"
                  >
                    Horarios de atención (mostrados al pie de la tienda)
                  </label>
                  <input
                    id="cfg-schedule"
                    type="text"
                    value={scheduleInput}
                    onChange={(e) => {
                      settingsDirtyRef.current = true;
                      setScheduleInput(e.target.value);
                    }}
                    placeholder="Ej: Miércoles a Domingos · 20:30 a 23:30 hs"
                    className="w-full rounded-xl border border-line-strong bg-white px-3.5 py-2.5 text-sm text-ink focus:border-line-strong min-h-11 "
                  />
                </div>

                <div className="rounded-xl border border-line bg-paper p-3.5">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={autoScheduleInput}
                      onChange={(e) => {
                        settingsDirtyRef.current = true;
                        setAutoScheduleInput(e.target.checked);
                      }}
                      className="mt-0.5 h-4 w-4 accent-orange-deep"
                    />
                    <span>
                      <span className="block text-sm font-extrabold text-ink">
                        Abrir y cerrar el local automáticamente
                      </span>
                      <span className="block text-xs text-ink-soft">
                        La tienda se abre y se cierra sola según estos horarios (hora de Argentina). El
                        botón &quot;Local Abierto/Cerrado&quot; del panel la pisa hasta el próximo cambio de horario.
                      </span>
                    </span>
                  </label>

                  <div className={`mt-3 space-y-1.5 ${autoScheduleInput ? "" : "opacity-50"}`}>
                    {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
                      const day = weeklyInput[dow];
                      const update = (patch: Partial<typeof day>) => {
                        settingsDirtyRef.current = true;
                        setWeeklyInput((prev) =>
                          prev.map((d, i) => (i === dow ? { ...d, ...patch } : d))
                        );
                      };
                      return (
                        <div key={dow} className="flex flex-wrap items-center gap-2 text-xs">
                          <label className="flex w-28 cursor-pointer items-center gap-2 font-bold text-ink">
                            <input
                              type="checkbox"
                              checked={day.enabled}
                              onChange={(e) => update({ enabled: e.target.checked })}
                              className="h-4 w-4 accent-orange-deep"
                            />
                            {DAY_NAMES[dow]}
                          </label>
                          {day.enabled ? (
                            <>
                              <input
                                type="time"
                                aria-label={`${DAY_NAMES[dow]} apertura`}
                                value={day.open}
                                onChange={(e) => update({ open: e.target.value })}
                                className="rounded-lg border border-line-strong bg-surface px-2 py-1 font-mono text-ink focus:border-line-strong min-h-11 "
                              />
                              <span className="text-ink-soft">a</span>
                              <input
                                type="time"
                                aria-label={`${DAY_NAMES[dow]} cierre`}
                                value={day.close}
                                onChange={(e) => update({ close: e.target.value })}
                                className="rounded-lg border border-line-strong bg-surface px-2 py-1 font-mono text-ink focus:border-line-strong min-h-11 "
                              />
                              {day.close <= day.open && (
                                <span className="text-xs text-ink-soft">(cierra al día siguiente)</span>
                              )}
                            </>
                          ) : (
                            <span className="text-ink-soft">Cerrado</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      settingsDirtyRef.current = true;
                      setScheduleInput(suggestScheduleLabel(weeklyInput));
                    }}
                    className="mt-3 text-xs font-bold text-orange-deep underline underline-offset-2 hover:text-ink min-h-11"
                  >
                    Usar estos horarios como texto de la tienda
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="cfg-closed-msg"
                    className="mb-1 block text-xs font-bold text-ink-soft"
                  >
                    Mensaje mostrado en la tienda cuando el local está cerrado
                  </label>
                  <textarea
                    id="cfg-closed-msg"
                    rows={2}
                    value={closedMessageInput}
                    onChange={(e) => {
                      settingsDirtyRef.current = true;
                      setClosedMessageInput(e.target.value);
                    }}
                    placeholder="Ej: Abrimos Miércoles a Domingos de 20:30 a 23:30 hs. ¡Te esperamos!"
                    className="w-full resize-none rounded-xl border border-line-strong bg-white px-3.5 py-2.5 text-sm text-ink focus:border-line-strong "
                  />
                </div>

                <div className="max-w-sm">
                  <label
                    htmlFor="cfg-pin"
                    className="mb-1 block text-xs font-bold text-ink-soft"
                  >
                    Cambiar PIN de acceso /admin (mín. 4 dígitos)
                  </label>
                  <input
                    id="cfg-pin"
                    type="password"
                    autoComplete="new-password"
                    value={pinConfigInput}
                    onChange={(e) => {
                      settingsDirtyRef.current = true;
                      setPinConfigInput(e.target.value);
                    }}
                    placeholder="Dejar vacío para mantener el actual (mínimo 6 caracteres)"
                    className="w-full rounded-xl border border-line-strong bg-white px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-muted focus:border-line-strong min-h-11 "
                  />
                </div>

                {settingsError && (
                  <p className="rounded-xl border border-danger bg-danger-tint p-3 text-xs font-semibold text-danger">
                    {settingsError}
                  </p>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="rounded-xl bg-orange px-5 py-2.5 text-sm font-extrabold text-ink hover:bg-orange-hover min-h-11"
                  >
                    Guardar cambios
                  </button>
                  {settingsSaved && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-done">
                      <Check className="h-4 w-4" />
                      Guardado en vivo
                    </span>
                  )}
                </div>
              </form>
            </section>

            {/* Gestor de Categorías con Deshacer */}
            <section id="cfg-categorias" className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center gap-2 border-b border-line pb-3">
                <FolderPlus className="h-5 w-5 text-orange-deep" />
                <div>
                  <h2 className="text-lg font-extrabold text-ink">
                    Categorías de la carta
                  </h2>
                  <p className="text-xs text-ink-soft">
                    Ordená las secciones con las flechas. Al quitar una categoría sus platos se conservan.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <UndoBanner
                  message={
                    deletedCatUndo
                      ? `Quitaste la categoría "${deletedCatUndo.name}".`
                      : null
                  }
                  onUndo={() => void handleUndoDeleteCategory()}
                  onDismiss={() => setDeletedCatUndo(null)}
                />

                {categories.map((cat, index) => {
                  const dishCount = products.filter((p) => p.category === cat.id).length;
                  const confirming = confirmDeleteCatId === cat.id;

                  return (
                    <div
                      key={cat.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            disabled={catBusy || index === 0}
                            onClick={() => void handleMoveCategory(index, -1)}
                            aria-label={`Subir ${cat.name}`}
                            title="Subir posición"
                            className="flex h-11 w-11 items-center justify-center rounded border border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={catBusy || index === categories.length - 1}
                            onClick={() => void handleMoveCategory(index, 1)}
                            aria-label={`Bajar ${cat.name}`}
                            title="Bajar posición"
                            className="flex h-11 w-11 items-center justify-center rounded border border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold text-ink">
                              {cat.name}
                            </span>
                            {cat.is_system ? (
                              <span className="rounded-md border border-line-strong bg-orange-tint px-2 py-0.5 text-xs font-bold uppercase text-orange-deep">
                                Fija
                              </span>
                            ) : null}
                            <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs font-semibold text-ink-soft">
                              {cat.pricing_mode === "single" ? "Precio único" : "Simple a Cuádruple"}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-ink-soft tabular-nums">
                            {dishCount} {dishCount === 1 ? "plato cargado" : "platos cargados"}
                          </p>
                        </div>
                      </div>

                      {!cat.is_system && (
                        <div className="flex items-center gap-1.5">
                          {confirming ? (
                            <>
                              <button
                                type="button"
                                disabled={catBusy}
                                onClick={() => void handleDeleteCategory(cat.id)}
                                className="rounded-lg border border-danger bg-danger-tint px-2.5 py-1.5 text-xs font-extrabold text-danger hover:bg-danger-tint disabled:opacity-50 min-h-11"
                              >
                                Quitar categoría (conserva platos)
                              </button>
                              <button
                                type="button"
                                disabled={catBusy}
                                onClick={() => setConfirmDeleteCatId(null)}
                                className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink-soft hover:text-ink min-h-11"
                              >
                                Cancelar
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatId(cat.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink-soft transition hover:border-danger hover:text-danger min-h-11"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Eliminar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleCreateCategory}
                className="mt-4 space-y-3 border-t border-line pt-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-cat-name"
                      className="mb-1 block text-xs font-bold text-ink-soft"
                    >
                      Nombre nueva categoría
                    </label>
                    <input
                      id="new-cat-name"
                      type="text"
                      maxLength={40}
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Ej: Bebidas o Sánguches de Milanesa"
                      className="w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong min-h-11 "
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-cat-mode"
                      className="mb-1 block text-xs font-bold text-ink-soft"
                    >
                      Formato de precios
                    </label>
                    <select
                      id="new-cat-mode"
                      value={newCatMode}
                      onChange={(e) => setNewCatMode(e.target.value as CategoryPricingMode)}
                      className="w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink focus:border-line-strong min-h-11 "
                    >
                      <option value="single">Precio único (Bebidas, Sánguches, Papas)</option>
                      <option value="burgers">Por medallones: Simple a Cuádruple</option>
                    </select>
                  </div>
                </div>

                {catError && (
                  <p className="rounded-xl border border-danger bg-danger-tint p-3 text-xs font-semibold text-danger">
                    {catError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={catBusy || !newCatName.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sunken px-4 py-2.5 text-xs font-extrabold text-ink ring-1 ring-line-strong transition hover:bg-orange hover:text-ink hover:ring-orange-deep disabled:opacity-50 min-h-11"
                >
                  <Plus className="h-4 w-4" />
                  {catBusy ? "Guardando..." : "Crear categoría"}
                </button>
              </form>
            </section>
            <div id="cfg-agregados">
              <AddonsEditor settings={settings} onSaved={() => void refresh()} onUnauthorized={onUnauthorized} />
            </div>
            <div id="cfg-mesas">
              <TablesEditor settings={settings} onSaved={() => void refresh()} onUnauthorized={onUnauthorized} />
            </div>
            <div id="cfg-mozo">
              <WaitersEditor onUnauthorized={onUnauthorized} />
            </div>
          </div>
  );
}
