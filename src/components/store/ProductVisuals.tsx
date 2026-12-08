import React from "react";
import { Leaf } from "lucide-react";
import { BEST_SELLER_SLUGS } from "@/components/store/highlights";
import type { Product } from "@/types/domain";

/** Las fotos PNG vienen recortadas y se apoyan directo; el resto trae fondo propio y va enmarcado. */
export function isCutout(url: string): boolean {
  return /\.png(\?|$)/i.test(url);
}

export function ProductPhoto({ product, className = "" }: { product: Product; className?: string }) {
  const cutout = isCutout(product.image_url);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={product.image_url}
      alt={product.name}
      className={`${className} ${cutout ? "object-contain" : "aspect-square rounded-xl object-cover"}`}
    />
  );
}

export function ProductBadges({ product }: { product: Product }) {
  const bestSeller = BEST_SELLER_SLUGS.includes(product.slug);
  const veggie = product.patty_type === "lentejas";
  if (!bestSeller && !veggie) return null;
  return (
    <>
      {bestSeller && <span className="mood-badge">Best Seller</span>}
      {veggie && (
        <span className="mood-badge mood-badge-veggie">
          <Leaf className="h-3 w-3" aria-hidden="true" />
          Veggie
        </span>
      )}
    </>
  );
}
