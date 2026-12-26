"use client";

import React, { useEffect } from "react";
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
  // La barra del navegador, del mismo tono que la página: en la v1 de noche es la tinta de la portada
  const dark = document.querySelector(".tienda-v1") ? "#1d1d1b" : "#2a2623";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? dark : "#fbf4e9");
}

const nextFrames = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

/**
 * Cambio de modo en pantallas táctiles: un círculo de color liso crece desde el botón, el modo cambia
 * tapado y el círculo se desvanece. Solo escala y opacidad, que las mueve la placa de video: el recorte
 * de la página entera (el de escritorio) se redibuja en cada cuadro y en celulares modestos se traba.
 */
async function wipe(x: number, y: number, radius: number, next: Theme, apply: () => void) {
  const cover = document.createElement("div");
  cover.className = "tema-telon";
  cover.setAttribute("aria-hidden", "true");
  const v1 = document.querySelector(".tienda-v1");
  cover.style.cssText = `left:${x - radius}px;top:${y - radius}px;width:${radius * 2}px;height:${radius * 2}px;background:${
    next === "dark" ? (v1 ? "#1d1d1b" : "#2a2623") : v1 ? "#ff5426" : "#fbf4e9"
  }`;
  document.body.appendChild(cover);
  try {
    await cover.animate({ transform: ["scale(0)", "scale(1)"] }, { duration: 300, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }).finished;
    apply();
    await nextFrames(); // que el modo nuevo ya esté dibujado antes de destaparlo
    await cover.animate({ opacity: [1, 0] }, { duration: 220, easing: "ease-out", fill: "forwards" }).finished;
  } finally {
    cover.remove();
  }
}

/**
 * Botón de modo claro u oscuro. `inline` lo deja fijo dentro de una cabecera o barra: así va en las tiendas,
 * donde abajo lo taparía «Ver mi pedido». El flotante (abajo a la izquierda) queda para el seguimiento y la
 * privacidad, que no tienen carrito.
 */
export function ThemeToggle({
  variant = "floating",
  className = "",
}: { variant?: "floating" | "inline"; className?: string } = {}) {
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

    if (root.classList.contains("tema-cambiando")) return; // un toque a la vez
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (!touch && !document.startViewTransition)) {
      apply();
      return;
    }

    const box = event.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    root.classList.add("tema-cambiando");
    if (touch) {
      wipe(x, y, radius, next, () => flushSync(apply))
        .catch(() => {})
        .finally(() => root.classList.remove("tema-cambiando"));
      return;
    }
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
      onClick={toggle}
      aria-label="Cambiar entre modo claro y oscuro"
      title="Modo claro u oscuro"
      className={`${
        variant === "inline"
          ? "tema-btn tema-btn-inline relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
          : "tema-btn fixed left-4 z-[28] flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-surface text-ink shadow-float"
      } ${className}`}
    >
      <Moon className="tema-luna h-5 w-5" aria-hidden="true" />
      <Sun className="tema-sol h-5 w-5" aria-hidden="true" />
    </button>
  );
}
