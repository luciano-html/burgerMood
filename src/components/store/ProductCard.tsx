import React from "react";
import { Plus } from "lucide-react";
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

  // En el celu la ficha de burger va horizontal (foto a la izquierda): entra el doble por pantalla
  const row = !compact;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className={`group relative flex h-full w-full overflow-hidden rounded-2xl border border-line bg-white text-left text-ink transition-colors hover:border-line-strong dark:border-transparent dark:bg-night-raised dark:text-surface dark:hover:bg-night-line ${
        row ? "flex-row sm:flex-col" : "flex-col"
      }`}
    >
      {/* Marco crema parejo para recortes y fotos con fondo; sin foto, el ícono de la marca */}
      <span className={`shrink-0 p-2 ${row ? "w-[40%] sm:w-full" : "w-full"}`}>
        {art ? (
          <ProductArt
            product={product}
            allProducts={allProducts}
            eager={eager}
            className={`w-full rounded-xl ${compact ? "aspect-square" : "aspect-square sm:aspect-[4/3]"} ${product.is_available ? "" : "opacity-60"}`}
          />
        ) : (
          <span
            aria-hidden="true"
            className={`flex w-full items-center justify-center rounded-xl bg-sunken text-ink-muted dark:bg-night-line/30 dark:text-night-soft ${
              compact ? "aspect-square" : "aspect-square sm:aspect-[4/3]"
            }`}
          >
            <span
              className="v1-mask h-1/3 w-1/3"
              style={{ WebkitMaskImage: "url(/images/brand/burger-icon.svg)", maskImage: "url(/images/brand/burger-icon.svg)" }}
            />
          </span>
        )}
      </span>
      <span className={`flex min-w-0 flex-1 flex-col gap-1 ${compact ? "p-3 pt-1" : "py-3 pr-3 sm:p-4 sm:pt-2"}`}>
        <span className={`card-name poster ${compact ? "text-xl leading-tight" : "text-2xl leading-none sm:text-3xl"}`}>{product.name}</span>
        <span className="flex flex-wrap gap-1.5 empty:hidden">
          <ProductBadges product={product} />
        </span>
        {!compact && (
          <span className="line-clamp-2 text-sm leading-snug text-ink-soft dark:text-night-soft sm:line-clamp-3">{shortDescription(product)}</span>
        )}
        <span className="mt-auto pr-12 pt-2">{price}</span>
      </span>
      {/* La ficha entera se toca: el «+» lo dice (decorativo, el botón es la ficha) */}
      {product.is_available && (
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-ink text-surface transition-transform duration-150 group-hover:scale-110 motion-reduce:transition-none dark:bg-orange dark:text-ink"
        >
          <Plus className="h-5 w-5" strokeWidth={2.5} />
        </span>
      )}
    </button>
  );
}
