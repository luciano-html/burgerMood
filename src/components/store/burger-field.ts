/**
 * Burgers que flotan alrededor de la carta (v1): dónde va cada una y cuál se vuelve puntero.
 * Pocas y sueltas, siempre enteras: ninguna queda tapada por una ficha, así cualquiera puede ser puntero.
 * Todo en píxeles relativos a `main#carta`. Sin DOM, para poder probarlo.
 */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FloatingBurger {
  /** Centro. */
  x: number;
  y: number;
  size: number;
  rot: number;
  /** Segundos de una vuelta de deriva, y desfase para que no se muevan a la par. */
  duration: number;
  delay: number;
  dx: number;
  dy: number;
}

const DRIFT = 7;
/** Aire alrededor de fichas y textos: la deriva no llega a tocarlos. */
const AIR = DRIFT + 1;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const near = (x: number, y: number, half: number, o: Rect) =>
  x + half > o.x - AIR && x - half < o.x + o.w + AIR && y + half > o.y - AIR && y - half < o.y + o.h + AIR;

export function layoutBurgers({
  width,
  height,
  obstacles,
  seed = 7,
}: {
  width: number;
  height: number;
  obstacles: Rect[];
  seed?: number;
}): FloatingBurger[] {
  if (width <= 0 || height <= 0) return [];
  const random = seeded(seed);
  const small = width < 640;
  const cell = small ? 48 : 66;
  /** Distancia mínima entre centros: es lo que las hace leer sueltas y no como estampado. */
  const apart = small ? 130 : 210;
  const [minSize, maxSize] = small ? [22, 38] : [26, 62];
  const placed: FloatingBurger[] = [];

  for (let cy = 0; cy < height; cy += cell) {
    const around = obstacles.filter((o) => o.y < cy + cell * 2.5 && o.y + o.h > cy - cell * 1.5);
    for (let cx = 0; cx < width; cx += cell) {
      // Varios intentos por casillero, cada vez más chica: así entran también en márgenes y huecos angostos
      for (let attempt = 0; attempt < 6; attempt++) {
        const room = 1 - attempt / 6;
        const size = Math.round(minSize + (maxSize - minSize) * random() * room);
        const x = cx + random() * cell;
        const y = cy + random() * cell;
        const half = size / 2;
        if (x < half || x > width - half || y < half + DRIFT || y > height - half - DRIFT) continue;
        if (around.some((o) => near(x, y, half, o))) continue;
        if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < apart)) continue;
        const angle = random() * Math.PI * 2;
        placed.push({
          x,
          y,
          size,
          rot: Math.round(random() * 50 - 25),
          duration: 8 + random() * 6,
          delay: -random() * 14,
          dx: Math.cos(angle) * DRIFT,
          dy: Math.sin(angle) * DRIFT,
        });
        break;
      }
    }
  }
  return placed;
}

/**
 * La burger más cercana al mouse. Primero entre las que se ven; si no hay ninguna en pantalla,
 * la más cercana de afuera (entra volando). `skip` deja afuera las que no se pueden tomar. −1 si no hay ninguna.
 */
export function nearestBurger(burgers: FloatingBurger[], point: { x: number; y: number }, view: { top: number; bottom: number }, skip?: (index: number) => boolean): number {
  let best = -1;
  let bestSeen = false;
  let bestDistance = Infinity;
  burgers.forEach((b, i) => {
    if (skip?.(i)) return;
    const seen = b.y - b.size / 2 >= view.top && b.y + b.size / 2 <= view.bottom;
    const distance = Math.hypot(b.x - point.x, b.y - point.y);
    if ((seen && !bestSeen) || (seen === bestSeen && distance < bestDistance)) {
      best = i;
      bestSeen = seen;
      bestDistance = distance;
    }
  });
  return best;
}
