"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { layoutBurgers, type FloatingBurger, type Rect } from "@/components/store/burger-field";

/** Alto de cada tramo: solo se mueven los que están cerca de la pantalla. */
const BAND = 600;
/** Posición dentro de `root` sin contar transforms (las fichas entran subiendo). */
function placeOf(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

function readObstacles(root: HTMLElement): Rect[] {
  const list: Rect[] = [];
  root.querySelectorAll<HTMLElement>("[data-float-avoid], section h2, section h2 + p, .v1-rule, .v1-count, .v1-promo, section ul > li").forEach((el) => {
    list.push(placeOf(el, root));
  });
  // La barra pegada cambia de offsetTop al scrollear: se usa el lugar que ocupa arriba de todo
  const nav = root.querySelector<HTMLElement>("nav");
  const before = nav?.previousElementSibling as HTMLElement | null | undefined;
  if (nav && before) list.push({ x: 0, y: placeOf(before, root).y, w: root.offsetWidth, h: nav.offsetHeight });
  return list;
}

/**
 * Alrededor de la carta: algunas burgers de la marca flotando, tono sobre tono.
 * Decorativo: es solo el fondo, no recibe clics ni foco.
 */
export function BurgerField() {
  const layerRef = useRef<HTMLDivElement>(null);
  const [burgers, setBurgers] = useState<FloatingBurger[]>([]);

  const bands = useMemo(() => {
    const out: { burger: FloatingBurger; index: number }[][] = [];
    burgers.forEach((burger, index) => (out[Math.floor(burger.y / BAND)] ??= []).push({ burger, index }));
    return Array.from(out, (band) => band ?? []);
  }, [burgers]);

  // Reparto: se rehace solo si cambia el tamaño de la carta
  useEffect(() => {
    const root = layerRef.current?.parentElement;
    if (!root) return;
    let last = "";
    let timer = 0;
    const place = () => {
      const width = root.clientWidth;
      const height = root.offsetHeight;
      const key = `${width}x${height}`;
      if (key === last) return;
      last = key;
      setBurgers(layoutBurgers({ width, height, obstacles: readObstacles(root) }));
    };
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(place, 120);
    });
    observer.observe(root);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  // Solo derivan los tramos cercanos a la pantalla
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.toggleAttribute("data-on", e.isIntersecting)),
      { rootMargin: "120px 0px" }
    );
    layer.querySelectorAll("[data-band]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [bands]);

  return (
    <div ref={layerRef} aria-hidden="true" className="v1-field">
      {bands.map((band, i) => (
        <div key={i} data-band="" className="absolute inset-x-0" style={{ top: i * BAND, height: BAND }}>
          {band.map(({ burger: b, index }) => (
            <span
              key={index}
              className="v1-float"
              style={
                {
                  left: b.x - b.size / 2,
                  top: b.y - i * BAND - b.size / 2,
                  width: b.size,
                  height: b.size,
                  rotate: `${b.rot}deg`,
                  animationDuration: `${b.duration.toFixed(1)}s`,
                  animationDelay: `${b.delay.toFixed(1)}s`,
                  "--dx": `${b.dx.toFixed(1)}px`,
                  "--dy": `${b.dy.toFixed(1)}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}
