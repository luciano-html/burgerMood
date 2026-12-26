"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { shortDescription } from "@/components/store/ProductCard";
import { comboCutouts, isCutout, isPlaceholder } from "@/components/store/ProductVisuals";
import { formatARS } from "@/lib/format";
import { canOptimize } from "@/lib/image-src";
import type { Product } from "@/types/domain";

/**
 * Tarjeta apaisada, con la composición del hero de la v2: texto a la izquierda y, a la derecha, las
 * burgers recortadas sobre dos aros finos con el sello naranja. En unidades de diseño; se escala.
 */
const DESIGN_W = 520;
const DESIGN_H = 340;
const FACE = 0.92; // ancho de la tarjeta dentro de cada paso del arco (el resto es el hueco)
const ORANGE = "#ff5426";

/** Paso del arco: en el celu la tarjeta ocupa casi todo el ancho para que el texto se lea. */
const pitchFor = (w: number) => (w < 640 ? w * 0.9 : Math.min(w * 0.58, 600));
const ARC = 0.55; // radianes de giro por tarjeta
const DEPTH = 1.15; // fuerza de la perspectiva
const DROP = 0.14; // cuánto bajan los costados (en alturas de tarjeta)

const wrapIndex = (value: number, size: number) => ((value % size) + size) % size;
const signedWrap = (value: number, size: number) => wrapIndex(value + size / 2, size) - size / 2;

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !line) line = test;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[\s.,;:]+$/, "")}…`;
    return kept;
  }
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

interface Fonts {
  /** Peso del nombre de la promo: depende de la letra que use la carta. */
  nameWeight: string;
  poster: string;
  body: string;
  /** Serif de la marca (nombres) y mono (precios); sin ellas, la de cartel. */
  serif: string;
  num: string;
}

/** Colores leídos de los tokens del tema (claro u oscuro) en el momento de dibujar. */
interface Palette {
  card: string;
  ink: string;
  soft: string;
  accent: string;
  line: string;
  /** Destello junto al sello: el rojo de marca de día, el naranja de noche. */
  deco: string;
  /** Borde de la ficha: transparente de día; salmón de noche, para separar la ficha tinta del fondo negro. */
  edge: string;
}

interface CardArt {
  /** Recortes PNG de las burgers de la promo (1 a 3), ya cargados. */
  cutouts: HTMLImageElement[];
  /** Foto con fondo propio, si la promo no tiene recortes. */
  photo: HTMLImageElement | null;
}

/** Dibuja `img` dentro de la caja sin deformarla (contain). */
function drawContain(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const ratio = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * ratio;
  const dh = img.naturalHeight * ratio;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** Dibuja `img` llenando la caja y recortando lo que sobra (cover). */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const ratio = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / ratio;
  const sh = h / ratio;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

/**
 * Una promo con la composición del hero de la v2: a la izquierda la etiqueta, el nombre, qué trae y
 * el llamado; a la derecha las burgers recortadas sobre dos aros y el precio en el sello naranja.
 */
function paintCard(product: Product, art: CardArt, fonts: Fonts, colors: Palette, scale: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(DESIGN_W * scale);
  canvas.height = Math.round(DESIGN_H * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(scale, scale);
  const pad = 26;
  const available = product.is_available;

  roundRect(ctx, 0, 0, DESIGN_W, DESIGN_H, 24);
  ctx.fillStyle = colors.card;
  ctx.fill();
  if (colors.edge && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(colors.edge)) {
    // Trazo de 3 px recortado por el clip de abajo: queda 1,5 px por dentro del borde
    ctx.save();
    roundRect(ctx, 0, 0, DESIGN_W, DESIGN_H, 24);
    ctx.clip();
    ctx.strokeStyle = colors.edge;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.clip();

  // Lado derecho: aros, burgers y sello
  const cx = DESIGN_W * 0.735;
  const cy = DESIGN_H * 0.54;
  const ring = DESIGN_H * 0.39;
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1.5;
  for (const [r, alpha] of [
    [ring, 0.45],
    [ring * 0.84, 0.3],
  ] as const) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = available ? 1 : 0.45;
  const n = art.cutouts.length;
  if (n > 0) {
    // Se enciman como en la foto de la carta (cada una corre el 55 % de su ancho) y no pasan del lado
    // derecho de la ficha: del borde del texto al borde de la tarjeta
    const STEP = 0.55;
    const room = DESIGN_W - 10 - DESIGN_W * 0.48;
    const total = Math.min(ring * (n === 1 ? 2.2 : 2.6), room);
    const each = total / (1 + (n - 1) * STEP);
    const x0 = Math.min(cx - total / 2, DESIGN_W - 10 - total);
    art.cutouts.forEach((img, i) => drawContain(ctx, img, x0 + i * each * STEP, cy - each / 2, each, each));
  } else if (art.photo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, ring * 0.84, 0, Math.PI * 2);
    ctx.clip();
    drawCover(ctx, art.photo, cx - ring * 0.84, cy - ring * 0.84, ring * 1.68, ring * 1.68);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Precio en una pastilla naranja apenas girada (como los stickers de precio de las piezas):
  // 28 px de diseño ≈ 16 px reales en el celu, donde la ficha se ve a ~0,57×
  const lowest = Math.min(...product.variants.map((v) => v.price));
  const price = formatARS(lowest);
  let priceSize = 28;
  ctx.font = `700 ${priceSize}px ${fonts.num}`;
  while (ctx.measureText(price).width > 190 && priceSize > 20) {
    priceSize -= 1;
    ctx.font = `700 ${priceSize}px ${fonts.num}`;
  }
  const pillW = ctx.measureText(price).width + 32;
  const pillH = priceSize + 26;
  ctx.save();
  ctx.translate(DESIGN_W - pad - pillW / 2, pad + pillH / 2 + 2);
  ctx.rotate((-4 * Math.PI) / 180);
  roundRect(ctx, -pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
  ctx.fillStyle = ORANGE;
  ctx.fill();
  ctx.fillStyle = "#1d1d1b";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(price, 0, 1);
  ctx.restore();

  // Destello de cuatro puntas junto al precio
  ctx.save();
  ctx.translate(DESIGN_W - pad - pillW - 14, pad + pillH + 8);
  ctx.fillStyle = colors.deco;
  ctx.beginPath();
  const sp = 12;
  ctx.moveTo(0, -sp);
  ctx.quadraticCurveTo(sp * 0.16, -sp * 0.16, sp, 0);
  ctx.quadraticCurveTo(sp * 0.16, sp * 0.16, 0, sp);
  ctx.quadraticCurveTo(-sp * 0.16, sp * 0.16, -sp, 0);
  ctx.quadraticCurveTo(-sp * 0.16, -sp * 0.16, 0, -sp);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Lado izquierdo
  const textW = DESIGN_W * 0.47 - pad;
  ctx.textAlign = "left";

  // Medidas pensadas para el celu, donde la ficha se ve a ~0,57×: la letra chica no baja de ~13 px
  // Sin etiqueta encima del nombre (el título ya dice «Promo»): solo se marca el estado agotado
  if (!available) {
    ctx.font = `800 19px ${fonts.body}`;
    const label = "AGOTADO HOY";
    const labelW = ctx.measureText(label).width + 28;
    roundRect(ctx, pad, pad, labelW, 36, 18);
    ctx.fillStyle = colors.ink;
    ctx.fill();
    ctx.fillStyle = colors.card;
    ctx.textBaseline = "middle";
    ctx.fillText(label, pad + 14, pad + 19);
  }

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = colors.ink;
  // El nombre grande en la serif de la marca, sin «Promo» encima: la sección ya se llama PROMOS
  const mainName = product.name.replace(/^promo\s+/i, "");
  let y = available ? pad + 6 : pad + 36 + 12;
  let size = 48;
  ctx.font = `${fonts.nameWeight} ${size}px ${fonts.serif}`;
  let nameLines = wrapText(ctx, mainName, textW, 3);
  if (nameLines.length > 1) {
    size = 38;
    ctx.font = `${fonts.nameWeight} ${size}px ${fonts.serif}`;
    nameLines = wrapText(ctx, mainName, textW, 3);
  }
  y += 6 + size * 0.86;
  nameLines.forEach((line, i) => {
    if (i > 0) y += size * 0.94;
    ctx.fillText(line, pad, y);
  });

  // Qué trae: las líneas que entren entre el nombre y el llamado
  const DESC = 22;
  const LEAD = 28;
  const ctaY = DESIGN_H - pad - 2;
  const first = y + 14 + DESC;
  const room = Math.floor((ctaY - 34 - first) / LEAD) + 1;
  if (room > 0) {
    ctx.fillStyle = colors.soft;
    ctx.font = `500 ${DESC}px ${fonts.body}`;
    wrapText(ctx, shortDescription(product), textW, Math.min(3, room)).forEach((line, i) => {
      ctx.fillText(line, pad, first + i * LEAD);
    });
  }

  // Llamado: la ficha entera se toca, esto lo dice
  ctx.fillStyle = colors.accent;
  ctx.font = `800 22px ${fonts.body}`;
  const cta = available ? "Tocá para pedirla" : "Volvé mañana";
  ctx.fillText(cta, pad, ctaY);
  if (available) {
    const ax = pad + ctx.measureText(cta).width + 10;
    const ay = ctaY - 6;
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + 14, ay);
    ctx.moveTo(ax + 8, ay - 6);
    ctx.lineTo(ax + 14, ay);
    ctx.lineTo(ax + 8, ay + 6);
    ctx.stroke();
  }
  return canvas;
}

/** Carga una imagen (optimizada si se puede); `null` si falla o tarda más de 6 s. */
function loadImage(url: string): Promise<HTMLImageElement | null> {
  const src = canOptimize(url) ? `/_next/image?url=${encodeURIComponent(url)}&w=384&q=75` : url;
  return new Promise((resolve) => {
    const img = new Image();
    const timer = window.setTimeout(() => resolve(null), 6000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.decoding = "async";
    img.src = src;
  });
}

/** Imágenes de cada promo: los recortes de sus burgers o, si no hay, su foto. */
async function loadArt(product: Product, allProducts: Product[]): Promise<CardArt> {
  const urls = comboCutouts(product, allProducts);
  if (urls.length === 0 && isCutout(product.image_url)) urls.push(product.image_url);
  if (urls.length > 0) {
    const cutouts = (await Promise.all(urls.map(loadImage))).filter((img): img is HTMLImageElement => img !== null);
    return { cutouts, photo: null };
  }
  const photo = isPlaceholder(product.image_url) ? null : await loadImage(product.image_url);
  return { cutouts: [], photo };
}

interface PromoArcProps {
  products: Product[];
  allProducts: Product[];
  onOpen: (product: Product) => void;
}

/**
 * Promos en un arco: cada tarjeta se corta en tiras que se curvan con perspectiva (canvas 2D).
 * No toma la rueda vertical: la página sigue scrolleando; se maneja arrastrando, con las flechas
 * o con los botones.
 */
export function PromoArc({ products, allProducts, onOpen }: PromoArcProps) {
  const count = products.length;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textures = useRef<HTMLCanvasElement[]>([]);
  const boxes = useRef<{ i: number; x0: number; x1: number; y0: number; y1: number; z: number }[]>([]);
  const pos = useRef(0); // posición continua, en tarjetas
  const target = useRef(0);
  const raf = useRef<number | null>(null);
  const drag = useRef<{ id: number; startX: number; startPos: number; lastX: number; moved: boolean } | null>(null);
  const scratch = useRef<HTMLCanvasElement | null>(null);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const reduced = useRef(false);
  const suppressClick = useRef(false);
  const [current, setCurrent] = useState(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || textures.current.length !== count) return;
    const { w, h, dpr } = size.current;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Cada tarjeta se arma entera y opaca aquí, y recién después se mezcla: así no se ven costuras
    const layer = (scratch.current ??= document.createElement("canvas"));
    if (layer.width !== canvas.width || layer.height !== canvas.height) {
      layer.width = canvas.width;
      layer.height = canvas.height;
    }
    const lctx = layer.getContext("2d");
    if (!lctx) return;

    const pitch = pitchFor(w);
    const cardW = pitch * FACE;
    const cardH = cardW * (DESIGN_H / DESIGN_W);
    const radius = pitch / ARC;
    const cx = w / 2;
    const cy = h / 2 - cardH * DROP * 0.35;
    const stripCount = Math.max(12, Math.ceil(cardW / 2.5));

    const order = Array.from({ length: count }, (_, i) => ({ i, d: signedWrap(i - pos.current, count) })).sort(
      (a, b) => Math.abs(b.d) - Math.abs(a.d)
    );
    boxes.current = [];

    for (const { i, d } of order) {
      const tex = textures.current[i];
      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.clearRect(0, 0, layer.width, layer.height);
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (let k = 0; k < stripCount; k++) {
        const sa = d + (k / stripCount - 0.5) * FACE;
        const sb = d + ((k + 1) / stripCount - 0.5) * FACE;
        const ta = sa * ARC;
        const tb = sb * ARC;
        if (Math.abs(ta) > 1.45 || Math.abs(tb) > 1.45) continue;
        const xa = cx + radius * Math.sin(ta);
        const xb = cx + radius * Math.sin(tb);
        const tm = (ta + tb) / 2;
        const z = Math.cos(tm);
        const scale = 1 / (1 + DEPTH * (1 - z));
        const dh = cardH * scale;
        const top = cy - dh / 2 + (1 - z) * cardH * DROP * 2.2;
        lctx.drawImage(
          tex,
          (k / stripCount) * tex.width,
          0,
          tex.width / stripCount + 1,
          tex.height,
          xa,
          top,
          xb - xa + 0.8,
          dh
        );
        x0 = Math.min(x0, xa);
        x1 = Math.max(x1, xb);
        y0 = Math.min(y0, top);
        y1 = Math.max(y1, top + dh);
      }
      if (x1 > x0) {
        boxes.current.push({ i, x0, x1, y0, y1, z: Math.cos(d * ARC) });
        const zc = Math.cos(d * ARC);
        ctx.globalAlpha = 0.5 + 0.5 * zc * zc;
        ctx.drawImage(layer, 0, 0);
      }
    }
    ctx.globalAlpha = 1;
  }, [count]);

  const tick = useCallback(() => {
    raf.current = null;
    const diff = target.current - pos.current;
    if (Math.abs(diff) < 0.0008) {
      pos.current = target.current;
      draw();
      return;
    }
    pos.current += diff * 0.14;
    draw();
    raf.current = requestAnimationFrame(tick);
  }, [draw]);

  const kick = useCallback(() => {
    if (reduced.current) {
      pos.current = target.current;
      draw();
      return;
    }
    if (raf.current === null) raf.current = requestAnimationFrame(tick);
  }, [draw, tick]);

  const goTo = useCallback(
    (index: number, absolute = false) => {
      target.current = absolute ? index : Math.round(target.current) + index;
      setCurrent(wrapIndex(Math.round(target.current), count));
      kick();
    },
    [count, kick]
  );

  // Texturas y medidas: esperan a las fuentes antes de dibujar las tarjetas
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    let cancelled = false;

    const probe = document.createElement("span");
    probe.className = "poster";
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;visibility:hidden;font-size:20px";
    probe.textContent = "Aa";
    wrap.appendChild(probe);
    const bodyProbe = document.createElement("span");
    bodyProbe.className = "font-body";
    bodyProbe.style.cssText = "position:absolute;visibility:hidden;font-weight:800";
    bodyProbe.textContent = "Aa";
    wrap.appendChild(bodyProbe);

    // Colores de la ficha según el tema: claro sobre la carta crema, «night-raised» sobre la carta oscura
    const tones: [keyof Palette, string, "color" | "backgroundColor"][] = [
      ["card", "bg-surface dark:bg-night-raised", "backgroundColor"],
      ["ink", "text-ink dark:text-surface", "color"],
      ["soft", "text-ink-soft dark:text-night-soft", "color"],
      ["accent", "text-orange-deep dark:text-orange", "color"],
      ["line", "text-line-strong dark:text-night-soft", "color"],
      ["deco", "v1-rule", "color"],
      ["edge", "v1-promo-edge", "color"],
    ];
    const toneProbes = tones.map(([, className]) => {
      const el = document.createElement("span");
      el.className = className;
      el.setAttribute("aria-hidden", "true");
      el.style.cssText = "position:absolute;visibility:hidden";
      wrap.appendChild(el);
      return el;
    });
    const readPalette = (): Palette =>
      Object.fromEntries(tones.map(([key, , prop], i) => [key, getComputedStyle(toneProbes[i])[prop]])) as unknown as Palette;

    let art: CardArt[] = [];
    let fonts: Fonts | null = null;
    const paint = () => {
      if (!fonts || art.length !== products.length) return;
      // La ficha se ve a ≤ 552 px de ancho: con la densidad de la pantalla (máx. 2) alcanza
      const scale = Math.min(2, window.devicePixelRatio || 1);
      const colors = readPalette();
      textures.current = products.map((p, i) => paintCard(p, art[i], fonts as Fonts, colors, scale));
      draw();
    };

    const measure = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(rect.width);
      const pitch = pitchFor(w);
      const h = Math.round(pitch * FACE * (DESIGN_H / DESIGN_W) * 1.22);
      size.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = `${h}px`;
      draw();
    };

    measure();
    Promise.all([
      document.fonts.load(`20px ${getComputedStyle(probe).fontFamily}`),
      document.fonts.load(`800 20px ${getComputedStyle(bodyProbe).fontFamily}`),
      document.fonts.ready,
    ])
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return;
        const poster = getComputedStyle(probe).fontFamily;
        const cssVar = (name: string) => getComputedStyle(wrap).getPropertyValue(name).trim();
        fonts = {
          poster,
          body: getComputedStyle(bodyProbe).fontFamily,
          serif: cssVar("--font-serif") || poster,
          num: cssVar("--font-num") || poster,
          nameWeight: cssVar("--promo-name-weight") || "400",
        };
        // La serif y la mono se piden aparte: el canvas no las descarga solo
        void Promise.all([document.fonts.load(`${fonts.nameWeight} 48px ${fonts.serif}`), document.fonts.load(`700 22px ${fonts.num}`)])
          .catch(() => undefined)
          .then(() => !cancelled && paint());
        // Primero sin fotos, así el carrusel aparece enseguida; las burgers entran cuando cargan
        if (art.length !== products.length) art = products.map(() => ({ cutouts: [], photo: null }));
        paint();
      });
    void Promise.all(products.map((p) => loadArt(p, allProducts))).then((loaded) => {
      if (cancelled) return;
      art = loaded;
      paint();
    });

    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    // Cambio de tema claro/oscuro: se redibujan las fichas con los colores nuevos
    // (si no se ve, después: redibujar todas las fichas trababa el cambio de modo)
    let later = 0;
    const themeObserver = new MutationObserver(() => {
      window.clearTimeout(later);
      const { top, bottom } = wrap.getBoundingClientRect();
      if (bottom > 0 && top < window.innerHeight) paint();
      else later = window.setTimeout(paint, 900);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      cancelled = true;
      observer.disconnect();
      themeObserver.disconnect();
      window.clearTimeout(later);
      probe.remove();
      bodyProbe.remove();
      toneProbes.forEach((el) => el.remove());
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [products, allProducts, draw]);

  const pick = (clientX: number, clientY: number): number | null => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const hits = boxes.current.filter((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
    if (hits.length === 0) return null;
    return hits.sort((a, b) => b.z - a.z)[0].i;
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    // Un gesto nuevo: en el celu, después de arrastrar no llega el click que había que descartar,
    // así que la bandera no puede sobrevivir al gesto (si no, se come el próximo toque)
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, startX: event.clientX, startPos: pos.current, lastX: event.clientX, moved: false };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    const dx = event.clientX - state.startX;
    if (Math.abs(dx) > 6) state.moved = true;
    if (!state.moved) return;
    const pitch = pitchFor(size.current.w);
    pos.current = state.startPos - dx / pitch;
    target.current = pos.current;
    state.lastX = event.clientX;
    draw();
  };

  const onPointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const state = drag.current;
    if (!state || state.id !== event.pointerId) return;
    drag.current = null;
    if (state.moved) {
      suppressClick.current = true;
      target.current = Math.round(pos.current);
      setCurrent(wrapIndex(target.current, count));
      kick();
    }
  };

  // El toque se resuelve en el click (no en pointerup): si se abriera antes, el click del mismo
  // gesto caería sobre el fondo del detalle y lo cerraría al instante.
  const onClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    const hit = pick(event.clientX, event.clientY);
    if (hit === null) return;
    const delta = signedWrap(hit - target.current, count);
    if (Math.abs(delta) < 0.5) onOpen(products[hit]);
    else goTo(delta);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(-1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(products[wrapIndex(Math.round(target.current), count)]);
    }
  };

  // Rueda horizontal (trackpad): la vertical queda para scrollear la página
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let acc = 0;
    let timer: number | undefined;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const pitch = pitchFor(size.current.w);
      acc += event.deltaX / pitch;
      pos.current += event.deltaX / pitch;
      target.current = pos.current;
      draw();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        target.current = Math.round(pos.current);
        setCurrent(wrapIndex(target.current, count));
        acc = 0;
        kick();
      }, 120);
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", onWheel);
      window.clearTimeout(timer);
    };
  }, [count, draw, kick]);

  return (
    <div ref={wrapRef} className="v1-bleed relative mt-4">
      <canvas
        ref={canvasRef}
        role="group"
        aria-roledescription="carrusel"
        aria-label="Promos. Flechas izquierda y derecha para cambiar, Enter para abrir."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onClick={onClick}
        onPointerCancel={() => {
          // El navegador tomó el gesto (scroll vertical): si ya se había movido el arco, se acomoda
          if (drag.current?.moved) {
            target.current = Math.round(pos.current);
            setCurrent(wrapIndex(target.current, count));
            kick();
          }
          drag.current = null;
        }}
        className="block w-full cursor-grab touch-pan-y select-none outline-none active:cursor-grabbing"
      />
      <p className="sr-only" role="status" aria-live="polite">
        {products[current]?.name}: {shortDescription(products[current])} {formatARS(Math.min(...products[current].variants.map((v) => v.price)))}
      </p>
      {/* El canvas solo se ve: para lectores de pantalla, todas las promos como lista (fuera del orden del Tab:
          con teclado se recorren con las flechas del carrusel) */}
      <ul className="sr-only" aria-label="Todas las promos">
        {products.map((product) => (
          <li key={product.id}>
            <button type="button" tabIndex={-1} onClick={() => onOpen(product)}>
              {product.name}: {shortDescription(product)} {formatARS(Math.min(...product.variants.map((v) => v.price)))}
              {product.is_available ? "" : " (agotada hoy)"}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-center gap-3">
        <button type="button" onClick={() => goTo(-1)} aria-label="Promo anterior" className="v1-ctrl inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2" aria-hidden="true">
          {products.map((p, i) => (
            <span
              key={p.id}
              data-on={i === current ? "" : undefined}
              className={`v1-dot h-2 rounded-full transition-all duration-200 motion-reduce:transition-none ${i === current ? "w-6" : "w-2"}`}
            />
          ))}
        </div>
        <button type="button" onClick={() => goTo(1)} aria-label="Promo siguiente" className="v1-ctrl inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
