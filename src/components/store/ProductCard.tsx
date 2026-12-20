import React from "react";
import { hasArt, ProductArt, ProductBadges } from "@/components/store/ProductVisuals";
import { formatARS } from "@/lib/format";
import type { Product } from "@/types/domain";

/** La frase de las papas se dice una vez por sección, no en cada tarjeta. */
export function shortDescription(product: Product): string {
  return product.description.replace(/\s*Incluye porción de papas\.?\s*$/i, "");
}

interface ProductCardProps {
  product: Product;
  allProducts: Product[];
  /** Fila chica: dips, bebidas y postres. */
  compact?: boolean;
  eager?: boolean;
  onOpen: () => void;
}

export function ProductCard({ product, allProducts, compact = false, eager, onOpen }: ProductCardProps) {
  const lowest = Math.min(...product.variants.map((v) => v.price));
  const art = hasArt(product, allProducts);
  const price = product.is_available ? (
    <span className="card-price poster text-2xl tabular-nums text-ink dark:text-surface">
      {product.variants.length > 1 && <span className="font-body text-xs font-medium normal-case text-ink-muted dark:text-night-soft">desde </span>}
      {formatARS(lowest)}
    </span>
  ) : (
    <span className="rounded-full bg-danger-tint px-2.5 py-1 text-xs font-bold text-danger">Agotado hoy</span>
  );

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-line bg-white text-left text-ink transition-colors hover:border-line-strong dark:border-transparent dark:bg-night-raised dark:text-surface dark:hover:bg-night-line"
    >
      {art && (
        <ProductArt
          product={product}
          allProducts={allProducts}
          eager={eager}
          className={`w-full ${compact ? "aspect-square" : "aspect-[4/3]"} ${product.is_available ? "" : "opacity-60"}`}
        />
      )}
      <span className={`flex flex-1 flex-col gap-1 ${compact ? "p-3" : "p-4"}`}>
        <span className={`card-name poster ${compact ? "text-xl leading-tight" : "text-3xl leading-none"}`}>{product.name}</span>
        <span className="flex flex-wrap gap-1.5 empty:hidden">
          <ProductBadges product={product} />
        </span>
        {!compact && (
          <span className="line-clamp-3 text-sm leading-snug text-ink-soft dark:text-night-soft">{shortDescription(product)}</span>
        )}
        <span className="mt-auto pt-2">{price}</span>
      </span>
    </button>
  );
}
