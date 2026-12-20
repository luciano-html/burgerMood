import React from "react";
import { Leaf } from "lucide-react";
import { BEST_SELLER_SLUGS } from "@/components/store/highlights";
import { responsiveImage } from "@/lib/image-src";
import type { Product } from "@/types/domain";

/** Las fotos PNG vienen recortadas y se apoyan sobre la ficha; el resto trae fondo propio. */
export function isCutout(url: string): boolean {
  return /\.png(\?|$)/i.test(url) && !isPlaceholder(url);
}

/** El logo se usa como relleno cuando todavía no hay foto del producto. */
export function isPlaceholder(url: string): boolean {
  return !url || /\/logo\.png(\?|$)/i.test(url);
}

/** Recortes de las burgers de una promo (una por unidad, hasta 3). Vacío si falta alguno. */
export function comboCutouts(product: Product, allProducts: Product[]): string[] {
  const urls: string[] = [];
  for (const item of product.combo_items ?? []) {
    const url = allProducts.find((p) => p.id === item.productId)?.image_url ?? "";
    if (!isCutout(url)) return [];
    for (let i = 0; i < Math.max(1, item.quantity); i++) urls.push(url);
  }
  return urls.slice(0, 3);
}

export function hasArt(product: Product, allProducts: Product[]): boolean {
  return !isPlaceholder(product.image_url) || comboCutouts(product, allProducts).length > 0;
}

interface ProductArtProps {
  product: Product;
  allProducts: Product[];
  className?: string;
  /** La primera foto visible no se carga en diferido. */
  eager?: boolean;
  /** Ancho de la foto en pantalla (atributo `sizes`): elige el archivo optimizado justo. */
  sizes?: string;
}

/** Ancho de una tarjeta de la carta: casi todo el celular, ~300 px en pantallas anchas. */
const CARD_SIZES = "(min-width: 768px) 300px, 92vw";

/** Foto del producto dentro de una ficha crema. Llena el contenedor que la envuelve. */
export function ProductArt({ product, allProducts, className = "", eager = false, sizes = CARD_SIZES }: ProductArtProps) {
  const combo = comboCutouts(product, allProducts);
  const loading = eager ? "eager" : "lazy";

  return (
    <span className={`tarjeta-foto relative flex overflow-hidden bg-surface ${className}`}>
      {combo.length > 0 ? (
        <span role="img" aria-label={product.name} className="flex w-full items-center justify-center px-2">
          {combo.map((url, index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={index}
              {...responsiveImage(url, sizes)}
              alt=""
              loading={loading}
              decoding="async"
              className={`h-[86%] min-w-0 flex-1 object-contain ${index > 0 ? "-ml-[9%]" : ""}`}
            />
          ))}
        </span>
      ) : isPlaceholder(product.image_url) ? null : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...responsiveImage(product.image_url, sizes)}
          alt={product.name}
          loading={loading}
          decoding="async"
          className={`h-full w-full ${isCutout(product.image_url) ? "object-contain [scale:1.15]" : "object-cover"}`}
        />
      )}
    </span>
  );
}

export function ProductBadges({ product }: { product: Product }) {
  const bestSeller = BEST_SELLER_SLUGS.includes(product.slug);
  const veggie = product.patty_type === "lentejas";
  if (!bestSeller && !veggie) return null;
  return (
    <>
      {bestSeller && <span className="mood-badge !bg-orange !text-ink">Best Seller</span>}
      {veggie && (
        <span className="mood-badge mood-badge-veggie">
          <Leaf className="h-3 w-3" aria-hidden="true" />
          Veggie
        </span>
      )}
    </>
  );
}
