"use client";

import { useCallback, useEffect, useState } from "react";

export interface SectionIndexItem {
  /** id del elemento de la página al que lleva este punto */
  id: string;
  label: string;
}

function headerBottom(): number {
  const header = document.querySelector("header");
  // En celular la cabecera no es fija: no tapa nada.
  if (!header || getComputedStyle(header).position !== "sticky") return 0;
  return header.getBoundingClientRect().bottom;
}

/**
 * Índice lateral con puntos: cada punto lleva a una sección, el de la sección que se está viendo
 * crece más (scroll-spy) y al pasar el mouse el resto crece un poco.
 * Pantallas anchas: todos los nombres visibles. Pantallas angostas: solo puntos, y el nombre
 * aparece en el activo o al pasar el mouse, para no tapar el contenido.
 */
export function SectionIndex({ items, ariaLabel }: { items: SectionIndexItem[]; ariaLabel: string }) {
  const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null);
  const idsKey = items.map((i) => i.id).join("|");

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = headerBottom() + 40;
      // Solo cuenta como "final de página" si la página realmente se puede scrollear y ya se scrolleó.
      const scrollable = document.documentElement.scrollHeight > window.innerHeight + 8;
      const atBottom =
        scrollable && window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = items[0]?.id ?? null;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= line) current = item.id;
      }
      if (atBottom && items.length > 0) {
        // Al llegar al final de la página, las secciones cortas finales nunca cruzan la línea.
        const last = items[items.length - 1];
        if (document.getElementById(last.id)) current = last.id;
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  const goTo = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - (headerBottom() + 16);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(0, top), behavior: calm ? "auto" : "smooth" });
    setActiveId(id);
  }, []);

  if (items.length < 2) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className="fixed left-1.5 top-1/2 z-20 max-h-[70vh] -translate-y-1/2 overflow-y-auto py-2 pr-2 [scrollbar-width:none] lg:left-4 [&::-webkit-scrollbar]:hidden"
    >
      <ul className="flex flex-col">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => goTo(item.id)}
                aria-current={active ? "location" : undefined}
                className="group flex min-h-11 min-w-11 items-center gap-2.5 text-left"
              >
                {/* El tamaño cambia de verdad (no con scale) para que el texto nunca quede recortado */}
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  <span
                    className={`rounded-full transition-all duration-200 ease-out ${
                      active
                        ? "h-4 w-4 bg-orange-deep shadow-[0_0_0_3px_rgba(255,84,38,0.3)]"
                        : "h-2 w-2 bg-line-strong group-hover:h-3 group-hover:w-3 group-hover:bg-line-strong"
                    }`}
                  />
                </span>
                <span
                  className={`whitespace-nowrap rounded-md transition-all duration-200 ease-out ${
                    active
                      ? "bg-surface px-1.5 py-0.5 text-sm font-extrabold text-ink lg:bg-transparent lg:px-0 lg:py-0"
                      : "hidden bg-surface px-1.5 py-0.5 text-xs font-bold text-ink-soft group-hover:inline group-hover:text-xs group-hover:text-ink lg:inline lg:bg-transparent lg:px-0 lg:py-0"
                  }`}
                >
                  {item.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
