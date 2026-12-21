/**
 * Ilustraciones de la portada de la v1, todas en el mismo formato sticker (troquel crema + trazo naranja).
 * Sale una al azar al entrar (la elige el servidor en cada visita) y otra cada vez que se cambia de modo.
 */
export const HERO_STICKERS = {
  dj: { rot: -3, ext: "svg" },
  fist: { rot: -5, ext: "svg" },
  girl: { rot: 4, ext: "svg" },
  mascot: { rot: 3, ext: "svg" },
  hand: { rot: -6, ext: "svg" },
  santa: { rot: 2, ext: "svg" },
  // Estas dos conservan la hamburguesa fotográfica de la pieza: van en WebP
  hug: { rot: -2, ext: "webp" },
  "girl-eating": { rot: 3, ext: "webp" },
} as const;

export type HeroStickerId = keyof typeof HERO_STICKERS;
export const HERO_STICKER_IDS = Object.keys(HERO_STICKERS) as HeroStickerId[];
export const heroStickerSrc = (id: HeroStickerId) => `/images/brand/sticker-${id}.${HERO_STICKERS[id].ext}`;

/** Papá Noel sale solo en diciembre (hora de Argentina, UTC−3 fija). */
export function isSeasonal(id: HeroStickerId, now = new Date()): boolean {
  if (id !== "santa") return true;
  const month = new Date(now.getTime() - 3 * 3600_000).getUTCMonth();
  return month === 11;
}

/** Una al azar entre las de temporada; con `except`, nunca esa. */
export function randomHeroSticker(except?: HeroStickerId, now = new Date()): HeroStickerId {
  const options = HERO_STICKER_IDS.filter((id) => id !== except && isSeasonal(id, now));
  return options[Math.floor(Math.random() * options.length)];
}
