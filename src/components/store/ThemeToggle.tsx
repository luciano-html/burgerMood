"use client";

import React, { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY } from "@/lib/theme";

type Theme = "light" | "dark";

const systemTheme = (): Theme => (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function paint(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#2a2623" : "#fbf4e9");
}

/**
 * Botón de modo claro u oscuro. Por defecto flota abajo a la izquierda (lo traen las raíces de la tienda).
 * `inline` lo deja en su lugar dentro de una cabecera. `hideWhileVisible` (id de un elemento) esconde el
 * flotante mientras ese elemento se ve, para no tener dos botones a la vez ni tapar la portada.
 */
export function ThemeToggle({
  variant = "floating",
  hideWhileVisible,
  id,
}: { variant?: "floating" | "inline"; hideWhileVisible?: string; id?: string } = {}) {
  const [hidden, setHidden] = useState(Boolean(hideWhileVisible));

  useEffect(() => {
    if (!hideWhileVisible) return;
    const target = document.getElementById(hideWhileVisible);
    if (!target) {
      setHidden(false);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting));
    observer.observe(target);
    return () => observer.disconnect();
  }, [hideWhileVisible]);

  // Sin elección guardada, sigue al sistema aunque cambie con la página abierta
  useEffect(() => {
    const sync = () => paint(storedTheme() ?? systemTheme());
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    sync();
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const next: Theme = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      paint(next);
      try {
        // Volver al del sistema es volver a seguirlo
        if (next === systemTheme()) localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, next);
      } catch {
        /* sin almacenamiento: cambia igual, solo no se recuerda */
      }
    };

    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }

    const box = event.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.classList.add("tema-cambiando");
    const transition = document.startViewTransition(() => flushSync(apply));
    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 580, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      })
      .catch(() => {});
    transition.finished.finally(() => root.classList.remove("tema-cambiando"));
  };

  return (
    <button
      type="button"
      id={id}
      onClick={toggle}
      aria-label="Cambiar entre modo claro y oscuro"
      title="Modo claro u oscuro"
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className={
        variant === "inline"
          ? "tema-btn tema-btn-inline relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          : `tema-btn fixed left-4 z-[28] flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-surface text-ink shadow-float transition-[opacity,translate] duration-300 motion-reduce:transition-none ${
              hidden ? "pointer-events-none translate-y-3 opacity-0" : ""
            }`
      }
    >
      <Moon className="tema-luna h-5 w-5" aria-hidden="true" />
      <Sun className="tema-sol h-5 w-5" aria-hidden="true" />
    </button>
  );
}
