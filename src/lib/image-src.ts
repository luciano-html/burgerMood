/**
 * Fotos de la carta pasadas por el optimizador de Next (`/_next/image`): WebP del ancho justo y
 * caché larga, en lugar de bajar el PNG original de 800 px (400–600 KB) desde Supabase.
 *
 * Los anchos tienen que estar en `images.imageSizes` / `deviceSizes` de next.config.mjs.
 */
const WIDTHS = [256, 384, 640, 828] as const;
const QUALITY = 75;

/** Solo pasan por el optimizador las fotos de Supabase Storage y las locales (`/images/...`). */
export function canOptimize(url: string | undefined | null): url is string {
  if (!url) return false;
  if (url.startsWith("/images/")) return true;
  try {
    const { protocol, hostname, pathname } = new URL(url);
    return protocol === "https:" && hostname.endsWith(".supabase.co") && pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

const optimized = (url: string, width: number) =>
  `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=${QUALITY}`;

/**
 * Atributos `src`, `srcSet` y `sizes` para un `<img>`. `sizes` describe el ancho en pantalla (CSS);
 * el navegador elige el archivo según ese ancho y la densidad del celular.
 */
export function responsiveImage(url: string, sizes: string): { src: string; srcSet?: string; sizes?: string } {
  if (!canOptimize(url)) return { src: url };
  return {
    src: optimized(url, 640),
    srcSet: WIDTHS.map((w) => `${optimized(url, w)} ${w}w`).join(", "),
    sizes,
  };
}
