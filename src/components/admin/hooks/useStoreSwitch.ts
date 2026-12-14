"use client";

import { overrideUntilForToggle } from "@/lib/store-schedule";
import { useStoreOpen } from "@/lib/use-store-open";
import type { AppStateSnapshot, StoreSettings } from "@/types/domain";

interface StoreSwitchOptions {
  settings: StoreSettings;
  setState: React.Dispatch<React.SetStateAction<AppStateSnapshot>>;
  refresh: () => Promise<void>;
  onUnauthorized: () => void;
}

/** Abrir y cerrar el local a mano, y volver al horario automático. */
export function useStoreSwitch({ settings, setState, refresh, onUnauthorized }: StoreSwitchOptions) {
  const storeOpen = useStoreOpen(settings);

  const handleToggleStoreOpen = async () => {
    const nextOpen = !storeOpen.open;
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        is_open: nextOpen,
        manual_override_until: overrideUntilForToggle(prev.settings, nextOpen),
      },
    }));
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ is_open: nextOpen }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    void refresh();
  };

  // Vuelve al horario automático: borra el pisado manual vigente
  const handleBackToSchedule = async () => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, manual_override_until: null },
    }));
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auto_schedule: true }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    void refresh();
  };

  return { storeOpen, handleToggleStoreOpen, handleBackToSchedule };
}
