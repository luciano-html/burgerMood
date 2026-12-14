"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Detecta cuándo un filtro `sticky` quedó pegado. Se pone el `sentinelRef` en un div de 1px justo antes
 * del filtro: cuando ese div sube por encima de `offset` (la altura de lo que hay fijo arriba), el filtro
 * está pegado. Se mide en cada scroll (no con IntersectionObserver) para que nunca quede desfasado.
 */
export function useStuck(offset = 0) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const sentinel = sentinelRef.current;
      if (sentinel) setStuck(sentinel.getBoundingClientRect().bottom <= offset);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [offset]);

  return { sentinelRef, stuck };
}

/**
 * "Burger Mood" de fondo: escondida detrás del filtro; cuando el filtro queda pegado baja deslizándose
 * y se queda a 4px de él. Va como hijo del filtro (que debe ser `sticky`, o sea posicionado).
 * `position` ubica la banda (por defecto, a lo ancho del filtro); `textClass` es la letra.
 */
export function StuckWatermark({
  stuck,
  position = "inset-x-0 top-full",
  textClass = "poster text-[clamp(2.25rem,6vw,3.75rem)] leading-[0.95]",
}: {
  stuck: boolean;
  position?: string;
  textClass?: string;
}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute mt-1 overflow-hidden ${position}`}>
      <p
        className={`${textClass} whitespace-nowrap pl-[3%] text-ink/[0.08] transition-transform duration-500 ease-out dark:text-white/[0.08] motion-reduce:transition-none ${
          stuck ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        Burger Mood
      </p>
    </div>
  );
}
