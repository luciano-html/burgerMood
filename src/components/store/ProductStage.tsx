"use client";

import React, { forwardRef } from "react";
import { Plus, SlidersHorizontal } from "lucide-react";
import { isCutout, ProductBadges, ProductPhoto } from "@/components/store/ProductVisuals";
import { SizePicker } from "@/components/store/SizePicker";
import { getAvailableAddonsForProduct } from "@/lib/addons";
import { doesProductIncludeFries, getEffectiveProductModules } from "@/lib/burger-modules";
import { formatARS } from "@/lib/format";
import type { Product, ProductVariant, StoreSettings } from "@/types/domain";

interface ProductStageProps {
  product: Product;
  variant: ProductVariant;
  settings: StoreSettings;
  onVariantChange: (variantId: string) => void;
  onQuickAdd: () => void;
  onCustomize: () => void;
}

/** El mostrador: la burger elegida, siempre a la vista, con el agregar directo. */
export const ProductStage = forwardRef<HTMLElement, ProductStageProps>(function ProductStage(
  { product, variant, settings, onVariantChange, onQuickAdd, onCustomize },
  ref
) {
  const categories = settings.categories;
  const isCombo = Boolean(product.combo_items?.length);
  const canCustomize =
    isCombo ||
    getAvailableAddonsForProduct(product, settings.addons, categories).length > 0 ||
    getEffectiveProductModules(product, categories).some((m) => m.removableByCustomer !== false);
  const canOrder = product.is_available && settings.is_open;
  const includesFries = doesProductIncludeFries(product, categories);
  // Las papas se dicen abajo, siempre visibles: no se repiten en la descripción recortada
  const description = includesFries
    ? product.description.replace(/s*Incluye porción de papas.?s*$/i, "")
    : product.description;
  const details = [product.bread, includesFries && "Incluye porción de papas"]
    .filter(Boolean)
    .join(" · ");

  return (
    <section
      ref={ref}
      aria-label="Producto elegido"
      className="sticky top-0 z-20 bg-orange px-4 pb-3.5 pt-3 text-ink min-[900px]:top-4 min-[900px]:rounded-2xl min-[900px]:p-4 [@media(max-height:600px)]:static"
    >
      <div className="grid grid-cols-[44%,1fr] items-center gap-3 min-[900px]:grid-cols-1">
        <div className="flex h-[min(160px,22vh)] items-center justify-center min-[900px]:h-64">
          <ProductPhoto
            key={product.id}
            product={product}
            className={`mood-swap h-full ${isCutout(product.image_url) ? "w-full" : "max-w-full"}`}
          />
        </div>
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap gap-1.5 empty:hidden">
            <ProductBadges product={product} />
          </div>
          <h2 className="mood-name text-[clamp(1.875rem,8vw,2.5rem)]">{product.name}</h2>
          <p className="mt-1 line-clamp-3 text-sm leading-snug">{description}</p>
          {details && <p className="mt-1 text-xs font-bold">{details}</p>}
        </div>
      </div>

      <div className="mt-2.5">
        {product.variants.length > 1 ? (
          <SizePicker variants={product.variants} value={variant.id} onChange={onVariantChange} tone="onOrange" />
        ) : (
          // Misma altura que los tamaños, para que la lista no salte al cambiar de producto
          <p className="flex min-h-14 items-center gap-2 rounded-xl bg-surface px-4 text-lg font-extrabold tabular-nums">
            {formatARS(variant.price)}
            {variant.compareAtPrice && variant.compareAtPrice > variant.price && (
              <span className="text-sm font-medium text-ink-muted line-through">
                {formatARS(variant.compareAtPrice)}
              </span>
            )}
          </p>
        )}
      </div>

      <div className="mt-2.5 flex gap-2">
        <button
          type="button"
          onClick={onQuickAdd}
          disabled={!canOrder}
          className="mood-btn flex-1 whitespace-nowrap bg-ink px-3 text-surface max-[359px]:px-2 max-[359px]:text-sm tabular-nums hover:bg-ink-soft"
        >
          {!settings.is_open ? (
            "Local cerrado"
          ) : !product.is_available ? (
            "Agotado hoy"
          ) : (
            <>
              <Plus className="h-5 w-5 max-[359px]:hidden" />
              Agregar · {formatARS(variant.price)}
            </>
          )}
        </button>
        {canCustomize && (
          <button
            type="button"
            onClick={onCustomize}
            aria-haspopup="dialog"
            className="mood-btn border-2 border-ink px-4 max-[359px]:px-3 max-[359px]:text-sm"
          >
            <SlidersHorizontal className="h-4 w-4 max-[359px]:hidden" />
            {isCombo ? "Ver qué trae" : "Armala"}
          </button>
        )}
      </div>
    </section>
  );
});
