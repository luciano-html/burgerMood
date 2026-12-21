"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowDown, Clock, ExternalLink, PackageSearch } from "lucide-react";
import { BrandLogo } from "@/components/BurgerMoodEmblem";
import { StatusPill } from "@/components/store/StatusPill";
import { ThemeToggle } from "@/components/store/ThemeToggle";
import { HERO_STICKERS, heroStickerSrc, randomHeroSticker, type HeroStickerId } from "@/components/store/hero-stickers";
import type { StoreSettings } from "@/types/domain";

interface HeroProps {
  /** Ajustes sin recalcular: la pastilla necesita el próximo cambio de horario. */
  rawSettings: StoreSettings;
  isOpen: boolean;
  onLookup: () => void;
  /** Todas las hamburguesas vienen con papas: se dice en el sello. */
  allWithFries: boolean;
  /** Los nombres de las burgers, en el orden de la carta: los recorre la cinta. */
  burgerNames?: string[];
  /** Ilustración de entrada, elegida al azar por el servidor en cada visita. */
  sticker: HeroStickerId;
}

/**
 * La cinta mide lo mismo que la de nombres que reemplaza: banda de 52 px y letras de 24 px en la
 * tipografía de la marca. El SVG usa píxeles reales (1 unidad = 1 px), así el tamaño no depende del ancho.
 */
/** Colores de la cinta: los define tienda-v1.css (tinta con crema de día, naranja con tinta de noche). */
const BAND = "var(--v1-band, #ff5426)";
const BAND_INK = "var(--v1-band-ink, #1d1d1b)";
const FRINGE = "var(--v1-fringe, #1d1d1b)";
const BAND_WIDTH = 52;
const FONT_SIZE = 24;
const FONT_WEIGHT = 700; // Space Grotesk llega a 700
/** Media altura de las mayúsculas de respaldo; al cargar la letra se mide la real. */
const BASELINE = 8.4;
const SCENE_H = 150;
/** Damero pegado a la cinta (ajuste del usuario en el mockup): rombos de 13 px a 12 px del borde de la banda. */
const FRINGE_CELL = 13;
const FRINGE_GAP = 12;
/** Velocidad de paseo: 120 × 0,5 = 60 px por segundo (antes 108). */
const BASE_SPEED = 0.5;
/** Hueco entre nombres: unos 46 px, la estrella (16 px) con ~15 px de aire de cada lado. */
const SLOT_SPACES = 9;

/** Una onda suave de punta a punta; arriba queda la portada y abajo la carta. */
const ribbonPath = (w: number) =>
  `M-100 76 C${w * 0.25} 76 ${w * 0.35} 44 ${w * 0.55} 54 S${w * 0.85} 84 ${w + 100} 52`;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const positiveMod = (v: number, m: number) => ((v % m) + m) % m;

interface RibbonProps {
  /** Cada nombre lleva su estrella a continuación, como en la cinta de antes. */
  names: string[];
}

/** SVG con un textPath que sigue la curva; las estrellas se colocan con coordenadas medidas. */
function Ribbon({ names }: RibbonProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const pathId = `cinta-${uid}`;
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);
  const shiftRef = useRef<SVGTSpanElement>(null);
  const badgeRefs = useRef<(SVGGElement | null)[]>([]);
  const [width, setWidth] = useState(0);
  const [fringe, setFringe] = useState("");
  const state = useRef({ offset: 0, speed: BASE_SPEED, paused: false, visible: true, pendingScroll: 0, lastY: 0 });

  const blank = "\u00A0".repeat(SLOT_SPACES);
  const cycle = names.map((name) => `${name}${blank}`).join("");
  // Vueltas justas para tapar la curva (ancho + 200 px) estimando 8 px por letra, que es menos de lo que
  // ocupa esta tipografía: una vuelta de sobra para el desplazamiento y nada más (cada letra se relayoutea por cuadro)
  const repeats = Math.min(14, Math.max(2, Math.ceil(((width || 1000) + 200) / (cycle.length * 8)) + 1));
  const text = cycle.repeat(repeats);
  const namesKey = names.join("|");

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const update = () => setWidth(Math.round(wrap.getBoundingClientRect().width));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    const path = pathRef.current;
    const textPath = textPathRef.current;
    if (!svg || !path || !textPath || width === 0) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = state.current;
    s.lastY = window.scrollY;

    let period = 0;
    let slots: number[] = [];
    let total = 0;
    /** Puntos de la curva cada SAMPLE px, medidos una sola vez: evita getPointAtLength en cada cuadro. */
    const SAMPLE = 2;
    let samples = new Float32Array(0);
    const shown: boolean[] = [];
    let frame: number | null = null;
    let last = 0;
    let cancelled = false;
    let ready = false;

    const render = () => {
      if (!ready) return;
      // Entre -period y 0: con una vuelta de sobra ya se tapa la curva entera
      const start = -positiveMod(s.offset, period);
      textPath.setAttribute("startOffset", start.toFixed(2));
      badgeRefs.current.forEach((el, k) => {
        if (!el) return;
        const at = start + Math.floor(k / slots.length) * period + slots[k % slots.length];
        const visible = at >= 0 && at <= total;
        if (visible !== shown[k]) {
          el.setAttribute("visibility", visible ? "visible" : "hidden");
          shown[k] = visible;
        }
        if (!visible) return;
        const [x, y] = pointAt(at);
        const [ax, ay] = pointAt(at - 4);
        const [bx, by] = pointAt(at + 4);
        const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
        el.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`);
      });
    };

    /** Punto de la curva a `at` px del inicio, interpolado entre las muestras. */
    const pointAt = (at: number): [number, number] => {
      const count = samples.length / 2;
      const f = clamp(at, 0, total) / SAMPLE;
      const i = Math.min(count - 2, Math.floor(f));
      const t = f - i;
      return [
        samples[i * 2] + (samples[i * 2 + 2] - samples[i * 2]) * t,
        samples[i * 2 + 1] + (samples[i * 2 + 3] - samples[i * 2 + 1]) * t,
      ];
    };

    const step = (now: number) => {
      frame = null;
      if (cancelled || !ready) return;
      const dt = Math.min(0.1, (now - last) / 1000 || 0);
      last = now;
      const delta = s.pendingScroll;
      s.pendingScroll = 0;
      const desired = clamp(BASE_SPEED + 0.5 * delta, -4, 5);
      const farther = Math.abs(desired - BASE_SPEED) > Math.abs(s.speed - BASE_SPEED);
      const factor = farther ? 0.12 : 0.03;
      s.speed += (desired - s.speed) * (1 - Math.pow(1 - factor, dt * 60));
      s.offset += 120 * s.speed * dt;
      render();
      schedule();
    };

    const schedule = () => {
      if (frame !== null || cancelled || !ready || prefersReduced || s.paused || !s.visible || document.hidden) return;
      frame = requestAnimationFrame(step);
    };

    // Centra las mayúsculas en la banda: baja la línea de base media altura de una «H» de la letra real
    const centerText = () => {
      const family = getComputedStyle(textPath).fontFamily;
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx || !family) return;
      ctx.font = `${FONT_WEIGHT} ${FONT_SIZE}px ${family}`;
      const cap = ctx.measureText("H").actualBoundingBoxAscent;
      if (cap > 0 && Number.isFinite(cap)) shiftRef.current?.setAttribute("dy", (cap / 2).toFixed(2));
    };

    const measure = () => {
      const single = textPath.getSubStringLength(0, cycle.length);
      if (!single || !Number.isFinite(single)) return false;
      period = single;
      // La estrella de cada nombre va en el centro de su hueco, medido con el texto ya dibujado
      let index = 0;
      slots = names.map((name) => {
        const end = textPath.getSubStringLength(0, index + name.length);
        index += name.length + SLOT_SPACES;
        const next = textPath.getSubStringLength(0, index);
        return end + (next - end) / 2;
      });
      total = path.getTotalLength();
      const count = Math.ceil(total / SAMPLE) + 1;
      samples = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) {
        const p = path.getPointAtLength(Math.min(total, i * SAMPLE));
        samples[i * 2] = p.x;
        samples[i * 2 + 1] = p.y;
      }
      ready = true;
      // Fleco de damero: tres hileras en tresbolillo, paralelas a la banda y debajo de ella
      const h = FRINGE_CELL / 2;
      const base = BAND_WIDTH / 2 + FRINGE_GAP + h;
      let shape = "";
      for (let at = 0; at <= total; at += FRINGE_CELL) {
        for (const [row, shift] of [[0, 0], [1, h], [2, 0]] as const) {
          const along = Math.min(total, at + shift);
          const [x, y] = pointAt(along);
          const [ax, ay] = pointAt(along - 3);
          const [bx, by] = pointAt(along + 3);
          const len = Math.hypot(bx - ax, by - ay) || 1;
          const tx = (bx - ax) / len;
          const ty = (by - ay) / len;
          const off = base + row * h;
          const cx = x - ty * off;
          const cy = y + tx * off;
          const r = h * 0.92;
          shape += `M${(cx + tx * r).toFixed(1)} ${(cy + ty * r).toFixed(1)}L${(cx - ty * r).toFixed(1)} ${(cy + tx * r).toFixed(1)}L${(cx - tx * r).toFixed(1)} ${(cy - ty * r).toFixed(1)}L${(cx + ty * r).toFixed(1)} ${(cy - tx * r).toFixed(1)}Z`;
        }
      }
      setFringe(shape);
      return true;
    };

    const boot = async () => {
      try {
        await document.fonts.ready;
      } catch {
        // sin la API de fuentes se mide igual
      }
      if (cancelled) return;
      centerText();
      let tries = 0;
      const attempt = () => {
        if (cancelled) return;
        if (measure()) {
          last = performance.now();
          render();
          schedule();
        } else if (tries++ < 20) setTimeout(attempt, 100);
      };
      attempt();
    };
    void boot();

    // El scroll de la página mueve la velocidad; no se intercepta la rueda
    const onScroll = () => {
      const y = window.scrollY;
      if (!s.paused) s.pendingScroll += (y - s.lastY) / 20;
      s.lastY = y;
      schedule();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const onVisibility = () => {
      last = performance.now();
      schedule();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const observer = new IntersectionObserver(
      ([entry]) => {
        s.visible = entry.isIntersecting;
        last = performance.now();
        schedule();
      },
      { rootMargin: "80px" }
    );
    observer.observe(svg);

    return () => {
      cancelled = true;
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
    };
  }, [namesKey, cycle, width]);

  const d = ribbonPath(width || 1000);
  return (
    <div ref={wrapRef} className="relative -mb-px w-full shrink-0 overflow-hidden" style={{ height: SCENE_H }}>
      {width > 0 && (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${SCENE_H}`}
          aria-hidden="true"
          focusable="false"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        >
          <path d={`${d} L${width + 100} ${SCENE_H + 200} L-100 ${SCENE_H + 200} Z`} className="fill-carta dark:fill-night" />
          {fringe && <path d={fringe} style={{ fill: FRINGE }} />}
          <path id={pathId} ref={pathRef} d={d} fill="none" style={{ stroke: BAND }} strokeWidth={BAND_WIDTH} />
          <text
            className="poster"
            fontSize={FONT_SIZE}
            xmlSpace="preserve"
            style={{ fill: BAND_INK, whiteSpace: "pre", fontWeight: FONT_WEIGHT }}
          >
            <textPath ref={textPathRef} href={`#${pathId}`} startOffset={-1e5} xmlSpace="preserve">
              {/* Chrome ignora dy en el textPath: el corrimiento va en un tspan */}
              <tspan ref={shiftRef} dy={BASELINE}>
                {text}
              </tspan>
            </textPath>
          </text>
          {Array.from({ length: repeats * names.length }, (_, i) => (
            <g
              key={i}
              ref={(el) => {
                badgeRefs.current[i] = el;
              }}
              visibility="hidden"
            >
              {/* La misma estrella de cuatro puntas que separaba los nombres */}
              <path
                style={{ fill: BAND_INK }}
                transform="translate(-8 -8) scale(0.6667)"
                d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z"
              />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}

/** Elemento de la marca dibujado con máscara (toma el color del texto). Decorativo. */
function BrandMark({ src, className }: { src: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`v1-mask pointer-events-none absolute ${className}`}
      style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` }}
    />
  );
}

const themeOf = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** Ilustración de la portada: la que eligió el servidor al entrar y otra al azar en cada cambio de modo. */
function HeroSticker({ initial }: { initial: HeroStickerId }) {
  const [pick, setPick] = useState<HeroStickerId>(initial);
  const pickRef = useRef<HeroStickerId>(initial);
  const nextRef = useRef<HeroStickerId | null>(null);
  const first = useRef(true);

  useEffect(() => {
    first.current = false;
    let last = themeOf();
    // Se sortea por adelantado la próxima y se precarga solo esa (no las ocho en cada visita)
    const prepare = () => {
      nextRef.current = randomHeroSticker(pickRef.current);
      new Image().src = heroStickerSrc(nextRef.current);
    };
    const idle = window.setTimeout(prepare, 2500);
    const observer = new MutationObserver(() => {
      const now = themeOf();
      if (now === last) return;
      last = now;
      const next = nextRef.current ?? randomHeroSticker(pickRef.current); // nunca la que se estaba viendo
      pickRef.current = next;
      // Dentro de la transición del botón de tema: que la nueva entre en la misma foto
      flushSync(() => setPick(next));
      prepare();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      observer.disconnect();
      window.clearTimeout(idle);
    };
  }, []);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={pick}
      src={heroStickerSrc(pick)}
      alt=""
      aria-hidden="true"
      fetchPriority={first.current ? "high" : undefined}
      // La de entrada ya viene en el HTML: el golpe de entrada es solo para los cambios de modo
      className={`tc-hero-img absolute inset-0 h-full w-full object-contain ${pick === initial && first.current ? "" : "v1-sticker-in"}`}
      style={{ rotate: `${HERO_STICKERS[pick].rot}deg` }}
    />
  );
}

export function Hero({ rawSettings, isOpen, onLookup, allWithFries, burgerNames, sticker }: HeroProps) {
  return (
    <div className={`v1-hero ${isOpen ? "" : "v1-hero-closed"}`}>
      {/* La portada mide una pantalla: la cinta siempre se ve al entrar (tamaños en tienda-v1.css). De borde a borde, con el mismo margen que la carta y el pie (--v1-gutter) */}
      <header className="v1-wrap v1-hero-top">
        <div className="flex items-center justify-between gap-2 py-3">
          <h1 className="min-w-0">
            <BrandLogo className="w-[124px] max-w-full text-ink min-[400px]:w-[150px] sm:w-[196px] min-[1800px]:w-[236px] min-[2300px]:w-[284px]" />
          </h1>
          <div className="flex shrink-0 items-center gap-2">
            <StatusPill settings={rawSettings} />
            {/* El botón de tema vive acá; el flotante aparece recién cuando esta cabecera sale de la pantalla */}
            <ThemeToggle variant="inline" id="tema-cabecera" />
            <button
              type="button"
              onClick={onLookup}
              aria-haspopup="dialog"
              aria-label="Seguir mi pedido"
              className="mood-btn-2 max-[519px]:w-11 max-[519px]:px-0"
            >
              <PackageSearch className="h-4 w-4" />
              <span className="max-[519px]:hidden">Seguir pedido</span>
            </button>
          </div>
        </div>

        {!isOpen && (
          <div role="status" className="on-ink flex items-start gap-3 rounded-2xl bg-ink px-4 py-2 md:py-3 text-surface dark:bg-black">
            <Clock className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="text-base font-bold">Ahora estamos cerrados</p>
              <p className="text-sm">{rawSettings.closed_message || rawSettings.schedule_label}</p>
            </div>
          </div>
        )}

        <div className="v1-hero-grid">
          <div className="v1-hero-copy">
            <div className="v1-hero-title">
            {/* Titular de las piezas: grotesca en mayúsculas + una palabra en script («SEGÚN TU / Signo») */}
            <p className="tc-up poster v1-hero-pedi text-ink">Pedí tu</p>
            <p
              aria-hidden="true"
              className="tc-up tc-up-1 script v1-hero-mood -rotate-[4deg] text-ink dark:text-orange"
            >
              mood.
            </p>
            <span className="sr-only">mood.</span>
            </div>
            <p className="tc-up tc-up-1 v1-hero-text text-lg font-medium leading-snug text-ink md:text-xl [text-wrap:balance] min-[1800px]:text-2xl">
              Smash burgers en Santo Tomé.{allWithFries ? " Todas vienen con papas." : ""}
            </p>
            <div className="tc-up tc-up-2 v1-hero-cta">
              <a
                href="#carta"
                onClick={(event) => {
                  // Lleva a la primera sección con el filtro pegado arriba, igual que tocar su píldora
                  const first = document.querySelector<HTMLElement>('#carta [id^="seccion-"]');
                  if (!first) return;
                  event.preventDefault();
                  first.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`${isOpen ? "mood-btn" : "mood-btn-2"} min-h-[56px] w-full shrink-0 text-lg sm:w-auto sm:px-10 md:min-h-[60px] min-[1800px]:min-h-[68px] min-[1800px]:px-12 min-[1800px]:text-xl`}
              >
                {/* Con el local cerrado no se invita a pedir: se invita a mirar */}
                {isOpen ? "Elegí tu burger" : "Mirá la carta"}
                <ArrowDown className="h-5 w-5" />
              </a>
              <a
                href="https://infotome.com.ar/locales/santo-tome-tiene-la-mejor-hamburguesa-local-burger-mood-se-llevo-el-premio/"
                target="_blank"
                rel="noopener noreferrer"
                className="mood-btn-2 h-auto w-full py-1 text-center leading-tight [text-wrap:balance] sm:w-auto min-[1800px]:text-base"
              >
                Mejor hamburguesa del Burger Festival SF 2026
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sr-only">(se abre la nota de Infotomé)</span>
              </a>
            </div>
            {/* Pie de marca de los posts: SINCE 2020, damero y hashtag */}
            <div aria-hidden="true" className="v1-hero-foot items-center gap-5 text-ink">
              <span className="flex h-[54px] w-[108px] flex-col items-center justify-center rounded-[50%] border-[2.5px] border-current text-center leading-none min-[1800px]:h-[66px] min-[1800px]:w-[132px]">
                <span className="text-sm font-medium min-[1800px]:text-base">SINCE</span>
                <span className="num text-sm min-[1800px]:text-base">2020</span>
              </span>
              <span className="v1-checker w-64 min-[1800px]:w-80" />
              <span className="poster text-lg leading-none min-[1800px]:text-xl">
                #CONSTRUIMOS
                <br />
                MOMENTOS
              </span>
            </div>
          </div>

          {/* Sticker de la marca: uno al azar al entrar y otro en cada cambio de modo */}
          <div className="v1-hero-art">
          <div className="v1-hero-art-box">
            <HeroSticker initial={sticker} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/brand/seal-buen-momento-color.svg"
              alt=""
              aria-hidden="true"
              className="v1-spin absolute -bottom-[2%] -right-[3%] w-[34%]"
            />
            <BrandMark src="/images/brand/sparkle.svg" className="v1-decor right-[6%] top-0 h-[10%] w-[10%]" />
            <BrandMark src="/images/brand/sparkle.svg" className="v1-decor -left-[5%] top-[58%] h-[7%] w-[7%]" />
            {allWithFries && (
              <p className="v1-papas absolute -left-[4%] top-[2%] flex aspect-square -rotate-[10deg] flex-col items-center justify-center rounded-full text-center leading-none">
                <span className="poster v1-papas-con">Con</span>
                <span className="script v1-papas-papas">papas</span>
              </p>
            )}
          </div>
          </div>
        </div>
      </header>
      {/* La cinta es la línea que separa la portada de la carta; el damero va pegado debajo */}
      <Ribbon names={burgerNames && burgerNames.length > 0 ? burgerNames : ["PEDÍ TU MOOD. CON PAPAS."]} />
    </div>
  );
}
