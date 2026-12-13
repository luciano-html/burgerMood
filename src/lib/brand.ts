/**
 * Identidad del local en un solo lugar: nombre visible y prefijo de los códigos de pedido.
 * Para adaptar el repo a otro negocio se cambia acá (ver docs/LOGICA_DE_NEGOCIO.md §20).
 */
export const STORE_NAME = "Burger Mood";

/** Usuario de Instagram del local, sin arroba. */
export const INSTAGRAM_USER = "burger.mood_";

/** Prefijo de los códigos de pedido: `BM-001`. */
export const ORDER_CODE_PREFIX = "BM";

/** Código de pedido válido: `BM-` + 1 a 9 dígitos. */
export const ORDER_CODE_RE = new RegExp(`^${ORDER_CODE_PREFIX}-\\d{1,9}$`);

/** `BM-131`, `bm131`, `#BM-131` o `131` → solo los dígitos (o `null` si no es un código). */
export function orderCodeDigits(raw: string): string | null {
  const digits = raw
    .trim()
    .toUpperCase()
    .replace(/^#/, "")
    .replace(new RegExp(`^${ORDER_CODE_PREFIX}-?`), "");
  return /^\d{1,9}$/.test(digits) ? digits : null;
}

export function orderCodeFromDigits(digits: string): string {
  return `${ORDER_CODE_PREFIX}-${digits}`;
}
