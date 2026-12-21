"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { layoutBurgers, nearestBurger, type FloatingBurger, type Rect } from "@/components/store/burger-field";

/** Alto de cada tramo: solo se mueven los que están cerca de la pantalla. */
const BAND = 600;
/** Alto de la barra de categorías pegada arriba: lo que queda debajo no se ve. */
const NAV_H = 64;
const FLY_MS = 320;
const RETURN_MS = 420;
const CURSOR = 48;

const CARD = "[data-burger-cards] button";
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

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
 * Alrededor de la carta: algunas burgers de la marca flotando, tono sobre tono. Al pasar el mouse por una ficha de
 * la carta, la más cercana vuela hasta el mouse y pasa a ser el puntero (cursor nativo,
 * sin retraso). Al salir queda libre y vuelve sola: la próxima ficha toma otra. Decorativo: no recibe clics ni foco, y en pantallas táctiles es solo el fondo.
 */
export function BurgerField() {
  const layerRef = useRef<HTMLDivElement>(null);
  const flyerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLSpanElement | null)[]>([]);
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

  // Puntero burger
  useEffect(() => {
    const root = layerRef.current?.parentElement;
    const flyer = flyerRef.current;
    if (!root || !flyer || burgers.length === 0) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    // El cursor tiene que estar listo antes del primer vuelo
    ["burger-cursor.png", "burger-cursor@2x.png", "burger-cursor-press.png"].forEach((f) => (new Image().src = `/images/brand/${f}`));

    interface Pose {
      x: number;
      y: number;
      scale: number;
      rot: number;
      tone: number;
    }
    /** Una burger fuera de su lugar. Cada una tiene su vuelo: la que vuelve ya no depende del mouse. */
    interface Flight {
      index: number;
      el: HTMLElement;
      pose: Pose;
      frame: number;
    }

    const mouse = { x: 0, y: 0 };
    /** La que está con el mouse (yendo o ya hecha puntero). */
    let held: Flight | null = null;
    /** Las que ya se soltaron y están volviendo a su lugar. */
    const returning = new Set<Flight>();
    /** La última que se soltó: la próxima vez le toca a otra. */
    let last = -1;

    const showItem = (index: number, visible: boolean) => {
      const el = itemRefs.current[index];
      if (el) el.style.visibility = visible ? "" : "hidden";
    };
    const home = (index: number): Pose => {
      const b = burgers[index];
      const r = root.getBoundingClientRect();
      return { x: r.left + b.x, y: r.top + b.y, scale: b.size / CURSOR, rot: b.rot, tone: 0 };
    };
    const atMouse = (): Pose => ({ x: mouse.x, y: mouse.y, scale: 1, rot: 0, tone: 1 });
    const paint = ({ el, pose }: Flight) => {
      el.style.transform = `translate(${pose.x - CURSOR / 2}px, ${pose.y - CURSOR / 2}px) rotate(${pose.rot}deg) scale(${pose.scale})`;
      el.style.setProperty("--tone", pose.tone.toFixed(3));
    };
    const animate = (flight: Flight, ms: number, target: () => Pose, done: () => void) => {
      cancelAnimationFrame(flight.frame);
      const from = { ...flight.pose };
      const start = performance.now();
      flight.el.style.visibility = "visible";
      paint(flight);
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / ms));
        const k = easeOut(t);
        const to = target();
        flight.pose = {
          x: mix(from.x, to.x, k),
          y: mix(from.y, to.y, k),
          scale: mix(from.scale, to.scale, k),
          rot: mix(from.rot, to.rot, k),
          tone: mix(from.tone, to.tone, k),
        };
        paint(flight);
        if (t < 1) flight.frame = requestAnimationFrame(step);
        else done();
      };
      flight.frame = requestAnimationFrame(step);
    };

    const land = (flight: Flight) => {
      flight.el.style.visibility = "hidden";
      root.setAttribute("data-burger-cursor", "");
    };
    /** La burger queda de nuevo en su lugar del fondo. */
    const settle = (flight: Flight) => {
      cancelAnimationFrame(flight.frame);
      flight.el.remove();
      returning.delete(flight);
      showItem(flight.index, true);
    };
    const pick = () => {
      const r = root.getBoundingClientRect();
      const point = { x: mouse.x - r.left, y: mouse.y - r.top };
      const view = { top: NAV_H - r.top, bottom: window.innerHeight - r.top };
      const away = (i: number) => Array.from(returning).some((f) => f.index === i);
      const other = nearestBurger(burgers, point, view, (i) => i === last || away(i));
      // Solo si no queda ninguna otra se repite la última
      return other >= 0 ? other : nearestBurger(burgers, point, view, away);
    };

    const grab = () => {
      if (held) return;
      const index = pick();
      if (index < 0) return;
      const flight: Flight = { index, el: flyer.cloneNode(true) as HTMLElement, pose: home(index), frame: 0 };
      // Desde donde se la ve ahora, con la deriva incluida
      const now = itemRefs.current[index]?.getBoundingClientRect();
      if (now) {
        flight.pose.x = now.left + now.width / 2;
        flight.pose.y = now.top + now.height / 2;
      }
      root.appendChild(flight.el);
      showItem(index, false);
      held = flight;
      if (reduced.matches) land(flight);
      else animate(flight, FLY_MS, atMouse, () => land(flight));
    };
    /** Suelta la burger del mouse. Desde acá vuelve sola y el puntero queda libre para tomar otra. */
    const release = (fly: boolean) => {
      const flight = held;
      if (!flight) return;
      const landed = root.hasAttribute("data-burger-cursor");
      root.removeAttribute("data-burger-cursor");
      held = null;
      last = flight.index;
      if (!fly || reduced.matches) return settle(flight);
      if (landed) flight.pose = atMouse();
      returning.add(flight);
      animate(flight, RETURN_MS, () => home(flight.index), () => settle(flight));
    };

    const cardOf = (target: EventTarget | null) => (target instanceof Element ? target.closest(CARD) : null);
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !cardOf(e.target)) return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      grab();
    };
    // Dejar una ficha es salir, aunque se pase directo a la de al lado: esa toma su propia burger
    const onOut = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !cardOf(e.target) || cardOf(e.relatedTarget) === cardOf(e.target)) return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      release(true);
    };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    // Al abrir el detalle la burger vuelve a su lugar, sin vuelo: el diálogo la taparía
    const onClick = (e: MouseEvent) => {
      if (cardOf(e.target)) release(false);
    };

    root.addEventListener("pointerover", onOver);
    root.addEventListener("pointerout", onOut);
    root.addEventListener("click", onClick);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      release(false);
      returning.forEach(settle);
      root.removeEventListener("pointerover", onOver);
      root.removeEventListener("pointerout", onOut);
      root.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", onMove);
    };
  }, [burgers]);

  return (
    <>
      <div ref={layerRef} aria-hidden="true" className="v1-field">
        {bands.map((band, i) => (
          <div key={i} data-band="" className="absolute inset-x-0" style={{ top: i * BAND, height: BAND }}>
            {band.map(({ burger: b, index }) => (
              <span
                key={index}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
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
      {/* Molde de la que vuela del fondo al mouse: cada vuelo usa su copia */}
      <div ref={flyerRef} aria-hidden="true" className="v1-flyer">
        <span className="v1-flyer-tone" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/brand/burger-cursor@2x.png" alt="" width={CURSOR} height={CURSOR} loading="lazy" />
      </div>
    </>
  );
}
