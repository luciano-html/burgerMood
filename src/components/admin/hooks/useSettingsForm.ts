"use client";

import React, { useEffect, useRef, useState } from "react";
import { DEFAULT_DELIVERY_ZONES } from "@/lib/burger-modules";
import { normalizeWeeklySchedule, type WeeklySchedule } from "@/lib/store-schedule";
import type { CategoryConfig, CategoryPricingMode, DeliveryZone, StoreSettings } from "@/types/domain";

interface DraftDeliveryZone {
  id: string;
  name: string;
  priceInput: string;
}

function toDraftZones(zones?: DeliveryZone[] | null): DraftDeliveryZone[] {
  const source = zones?.length ? zones : DEFAULT_DELIVERY_ZONES;
  return source.map((z) => ({
    id: z.id,
    name: z.name,
    priceInput: String(z.price),
  }));
}

interface SettingsFormOptions {
  settings: StoreSettings;
  categories: CategoryConfig[];
  /** La pestaña está a la vista: al salir se vuelven a aceptar los valores del servidor. */
  active: boolean;
  refresh: () => Promise<void>;
  onUnauthorized: () => void;
}

/** Formulario de configuración: el sondeo no pisa lo que se está editando. */
export function useSettingsForm({ settings, categories, active, refresh, onUnauthorized }: SettingsFormOptions) {
  // Estado local del formulario de configuración
  const settingsDirtyRef = useRef(false);
  const [whatsappInput, setWhatsappInput] = useState(settings.whatsapp_number);
  const [aliasInput, setAliasInput] = useState(settings.transfer_alias);
  const [pickupInput, setPickupInput] = useState(settings.pickup_address);
  const [burgersTitleInput, setBurgersTitleInput] = useState(settings.burgers_section_title);
  const [scheduleInput, setScheduleInput] = useState(settings.schedule_label);
  const [closedMessageInput, setClosedMessageInput] = useState(settings.closed_message);
  const [autoScheduleInput, setAutoScheduleInput] = useState(settings.auto_schedule);
  const [weeklyInput, setWeeklyInput] = useState<WeeklySchedule>(
    normalizeWeeklySchedule(settings.weekly_schedule)
  );
  const [pinConfigInput, setPinConfigInput] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Estado para gestor de Zonas de Envío
  const zonesDirtyRef = useRef(false);
  const [zonesDraft, setZonesDraft] = useState<DraftDeliveryZone[]>(() =>
    toDraftZones(settings.delivery_zones)
  );
  const [newZoneName, setNewZoneName] = useState("");
  const [newZonePrice, setNewZonePrice] = useState("");
  const [zonesBusy, setZonesBusy] = useState(false);
  const [zonesSaved, setZonesSaved] = useState(false);
  const [zonesError, setZonesError] = useState<string | null>(null);
  const [deletedZoneUndo, setDeletedZoneUndo] = useState<{
    zone: DraftDeliveryZone;
    index: number;
  } | null>(null);

  // Estado para gestor de Categorías
  const [newCatName, setNewCatName] = useState("");
  const [newCatMode, setNewCatMode] = useState<CategoryPricingMode>("single");
  const [catBusy, setCatBusy] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);
  const [deletedCatUndo, setDeletedCatUndo] = useState<{
    name: string;
    snapshot: CategoryConfig[];
  } | null>(null);

  useEffect(() => {
    if (!active) {
      settingsDirtyRef.current = false;
      zonesDirtyRef.current = false;
    }
  }, [active]);

  useEffect(() => {
    if (settingsDirtyRef.current) return;
    setWhatsappInput(settings.whatsapp_number);
    setAliasInput(settings.transfer_alias);
    setPickupInput(settings.pickup_address);
    setBurgersTitleInput(settings.burgers_section_title);
    setScheduleInput(settings.schedule_label);
    setClosedMessageInput(settings.closed_message);
    setAutoScheduleInput(settings.auto_schedule);
    setWeeklyInput(normalizeWeeklySchedule(settings.weekly_schedule));
  }, [
    settings.auto_schedule,
    settings.weekly_schedule,
    settings.whatsapp_number,
    settings.transfer_alias,
    settings.pickup_address,
    settings.burgers_section_title,
    settings.schedule_label,
    settings.closed_message,
  ]);

  useEffect(() => {
    if (zonesDirtyRef.current) return;
    setZonesDraft(toDraftZones(settings.delivery_zones));
  }, [settings.delivery_zones]);

  const persistZonesList = async (draftList: DraftDeliveryZone[]) => {
    const cleanZones: DeliveryZone[] = draftList
      .map((z) => ({
        id: z.id,
        name: z.name.trim(),
        price: Math.max(0, Math.round(Number(z.priceInput) || 0)),
      }))
      .filter((z) => z.name.length > 0);

    if (cleanZones.length === 0) {
      setZonesError("Dejá al menos una zona de envío activa.");
      return false;
    }

    setZonesBusy(true);
    setZonesError(null);
    setZonesSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          delivery_zones: cleanZones,
          delivery_fee: cleanZones[0].price,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return false;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudieron guardar las zonas.");
      }
      zonesDirtyRef.current = false;
      setZonesSaved(true);
      await refresh();
      window.setTimeout(() => setZonesSaved(false), 2500);
      return true;
    } catch (err) {
      setZonesError(err instanceof Error ? err.message : "Error guardando zonas.");
      return false;
    } finally {
      setZonesBusy(false);
    }
  };

  const handleUpdateZoneField = (
    idx: number,
    field: "name" | "priceInput",
    value: string
  ) => {
    zonesDirtyRef.current = true;
    setZonesDraft((prev) =>
      prev.map((z, i) => (i === idx ? { ...z, [field]: value } : z))
    );
  };

  const handleMoveZone = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= zonesDraft.length) return;
    zonesDirtyRef.current = true;
    setZonesDraft((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleRemoveZone = (idx: number) => {
    if (zonesDraft.length <= 1) return;
    const removed = zonesDraft[idx];
    zonesDirtyRef.current = true;
    setDeletedZoneUndo({ zone: removed, index: idx });
    setZonesDraft((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUndoDeleteZone = () => {
    if (!deletedZoneUndo) return;
    zonesDirtyRef.current = true;
    const { zone, index } = deletedZoneUndo;
    setZonesDraft((prev) => {
      const next = [...prev];
      next.splice(Math.min(next.length, index), 0, zone);
      return next;
    });
    setDeletedZoneUndo(null);
  };

  const handleAddZone = () => {
    const cleanName = newZoneName.trim();
    if (!cleanName) return;
    const price = Math.max(0, Math.round(Number(newZonePrice) || 0));
    const slug =
      cleanName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "zona";
    const id = `${slug}-${Date.now().toString().slice(-3)}`;

    zonesDirtyRef.current = true;
    const nextList = [...zonesDraft, { id, name: cleanName, priceInput: String(price) }];
    setZonesDraft(nextList);
    setNewZoneName("");
    setNewZonePrice("");
    void persistZonesList(nextList);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSettingsSaved(false);
    const trimmedNewPin = pinConfigInput.trim();
    const cleanZones: DeliveryZone[] = zonesDraft
      .map((z) => ({
        id: z.id,
        name: z.name.trim(),
        price: Math.max(0, Math.round(Number(z.priceInput) || 0)),
      }))
      .filter((z) => z.name.length > 0);

    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...(cleanZones.length > 0
          ? { delivery_zones: cleanZones, delivery_fee: cleanZones[0].price }
          : {}),
        whatsapp_number: whatsappInput,
        transfer_alias: aliasInput,
        pickup_address: pickupInput,
        burgers_section_title: burgersTitleInput,
        schedule_label: scheduleInput,
        closed_message: closedMessageInput,
        auto_schedule: autoScheduleInput,
        weekly_schedule: weeklyInput,
        admin_pin: trimmedNewPin || undefined,
      }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setSettingsError(data.error || "No se pudo guardar la configuración.");
      return;
    }
    if (trimmedNewPin.length >= 6) {
      // El servidor renueva la cookie de esta sesión; las otras sesiones quedan cerradas.
      setPinConfigInput("");
    }
    settingsDirtyRef.current = false;
    zonesDirtyRef.current = false;
    setSettingsSaved(true);
    void refresh();
    window.setTimeout(() => setSettingsSaved(false), 2500);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setCatBusy(true);
    setCatError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: newCatName.trim(),
          pricing_mode: newCatMode,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo crear la categoría.");
      }
      setNewCatName("");
      setNewCatMode("single");
      await refresh();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : "Error creando categoría.");
    } finally {
      setCatBusy(false);
    }
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setCatBusy(true);
    setCatError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderedIds: reordered.map((c) => c.id) }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo cambiar el orden.");
      }
      await refresh();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : "Error ordenando categorías.");
    } finally {
      setCatBusy(false);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    const targetCat = categories.find((c) => c.id === catId);
    const snapshot = categories.map((c) => ({ ...c }));
    setCatBusy(true);
    setCatError(null);
    try {
      const res = await fetch(`/api/categories/${catId}`, {
        method: "DELETE",
        headers: {
        },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo eliminar la categoría.");
      }
      setConfirmDeleteCatId(null);
      if (targetCat) {
        setDeletedCatUndo({ name: targetCat.name, snapshot });
      }
      await refresh();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : "Error eliminando categoría.");
    } finally {
      setCatBusy(false);
    }
  };

  const handleUndoDeleteCategory = async () => {
    if (!deletedCatUndo) return;
    const { snapshot } = deletedCatUndo;
    setDeletedCatUndo(null);
    setCatBusy(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ categories: snapshot }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (res.ok) {
        await refresh();
      }
    } finally {
      setCatBusy(false);
    }
  };

  return {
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
    setSettingsSaved,
    settingsError,
    setSettingsError,
    zonesDirtyRef,
    zonesDraft,
    setZonesDraft,
    newZoneName,
    setNewZoneName,
    newZonePrice,
    setNewZonePrice,
    zonesBusy,
    setZonesBusy,
    zonesSaved,
    setZonesSaved,
    zonesError,
    setZonesError,
    deletedZoneUndo,
    setDeletedZoneUndo,
    newCatName,
    setNewCatName,
    newCatMode,
    setNewCatMode,
    catBusy,
    setCatBusy,
    catError,
    setCatError,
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
  };
}

export type SettingsForm = ReturnType<typeof useSettingsForm>;
