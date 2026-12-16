"use client";

import { useEffect, useRef, useState } from "react";
import type { StaffRole } from "@/types/domain";

/**
 * Sesión del panel: PIN, rol y cierre. El rol lo define el servidor; el navegador no guarda el PIN
 * (la cookie httpOnly viaja sola).
 */
export function useAdminSession(onEnter?: (role: StaffRole) => void) {
  const [unlocked, setUnlocked] = useState(false);
  const [role, setRole] = useState<StaffRole>("owner");
  /** Nombre del mozo que entró ("Hola, Juan"). `null` para el dueño. */
  const [staffName, setStaffName] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [pinLocked, setPinLocked] = useState(false);
  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;

  const enterPanel = (nextRole: StaffRole, name: string | null = null) => {
    setRole(nextRole);
    setStaffName(nextRole === "waiter" ? name : null);
    onEnterRef.current?.(nextRole);
    setUnlocked(true);
  };

  const handleUnauthorized = () => {
    setUnlocked(false);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } catch {
      // Igual cierra el panel en pantalla
    }
    setUnlocked(false);
  };

  // Restaura la sesión al recargar
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 4000);
    setCheckingSession(true);

    const checkSession = async () => {
      try {
        const res = await fetch("/api/admin/auth", { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as { role?: StaffRole; name?: string | null };
          if (active) enterPanel(data.role === "waiter" ? "waiter" : "owner", data.name ?? null);
        }
      } catch {
        // Ignora timeout o error de red al restaurar sesión
      } finally {
        window.clearTimeout(timeoutId);
        if (active) setCheckingSession(false);
      }
    };
    void checkSession();
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = pinInput.trim();
    if (!candidate) {
      setPinError(true);
      return;
    }
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: candidate }),
      });
      if (res.ok) {
        const data = (await res.json()) as { role?: StaffRole; name?: string | null };
        enterPanel(data.role === "waiter" ? "waiter" : "owner", data.name ?? null);
        setPinError(false);
        setPinInput("");
      } else if (res.status === 429) {
        setPinLocked(true);
        setPinError(false);
      } else {
        setPinLocked(false);
        setPinError(true);
      }
    } catch {
      setPinError(true);
    }
  };

  return {
    unlocked,
    role,
    isWaiter: role === "waiter",
    staffName,
    checkingSession,
    pinInput,
    setPinInput,
    pinError,
    setPinError,
    pinLocked,
    handleUnlock,
    handleLogout,
    handleUnauthorized,
  };
}
