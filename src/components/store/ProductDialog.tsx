"use client";

import React, { useEffect, useId, useRef } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { AddonPicker } from "@/components/shared/AddonPicker";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import type { NewCartItem } from "@/components/store/cart";
import { useProductConfigurator } from "@/components/store/hooks/useProductConfigurator";
import { shortDescription } from "@/components/store/ProductCard";
import { hasArt, ProductArt, ProductBadges } from "@/components/store/ProductVisuals";
import { SizePicker } from "@/components/store/SizePicker";
import { doesProductIncludeFries, getCustomerChipLabel } from "@/lib/burger-modules";
import { formatARS } from "@/lib/format";
import type { Product, StoreSettings } from "@/types/domain";

interface ProductDialogProps {
  product: Product | null;
  /** Productos de la misma sección, para pasar de uno a otro sin cerrar. */
  siblings: Product[];
  onNavigate: (productId: string) => void;
  allProducts: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onAddToCart: (item: NewCartItem) => void;
}

export function ProductDialog({
  product,
  siblings,
  onNavigate,
  allProducts,
  settings,
  onClose,
  onAddToCart,
}: ProductDialogProps) {
  const commentId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const {
    variant,
    setVariantId,
    removable,
    removedIds,
    toggleRemoved,
    comboComponents,
    available,
    requested,
    setAddons,
    quantity,
    setQuantity,
    comment,
    setComment,
    lineTotal,
    showDescription,
    canOrder,
    add,
  } = useProductConfigurator({ product, allProducts, settings, onAdd: onAddToCart });
  const categories = settings.categories;

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [product?.id]);
  const position = siblings.findIndex((p) => p.id === product?.id);
  const goTo = (step: number) => {
    const next = siblings[position + step];
    if (next) onNavigate(next.id);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (add()) onClose();
  };

  return (
    <Sheet open={Boolean(product)} onClose={onClose} title={product?.name ?? ""} closeLabel="Cerrar detalle">
      {product && variant && (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div ref={bodyRef} className="flex-1 space-y-5 overflow-y-auto px-4 pb-4 pt-3">
            <div>
              {hasArt(product, allProducts) && (
                <ProductArt
                  key={product.id}
                  product={product}
                  allProducts={allProducts}
                  eager
                  className="aspect-[4/3] w-full rounded-2xl border border-line"
                />
              )}
              {position >= 0 && siblings.length > 1 && (
                <div className="mt-2 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => goTo(-1)}
                    disabled={position === 0}
                    aria-label="Producto anterior"
                    className="mood-icon-btn"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <p className="text-xs font-bold tabular-nums text-ink-muted">
                    {position + 1} de {siblings.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => goTo(1)}
                    disabled={position === siblings.length - 1}
                    aria-label="Producto siguiente"
                    className="mood-icon-btn"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
                <ProductBadges product={product} />
              </div>
              {showDescription && <p className="mt-2 text-base text-ink-soft">{shortDescription(product)}</p>}
              <p className="mt-1 text-sm font-bold empty:hidden">
                {[product.bread, doesProductIncludeFries(product, categories) && "Incluye porción de papas"]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            {comboComponents.length > 0 && (
              <section>
                <h3 className="text-lg font-bold">
                  Qué trae{quantity > 1 ? ` (llevando ${quantity})` : ""}
                </h3>
                <ul className="mt-1 divide-y divide-line">
                  {comboComponents.map((sub, index) => (
                    <li key={`${sub.productId}-${sub.variantId}-${index}`} className="py-2">
                      <p className="text-sm font-bold tabular-nums">
                        {sub.quantity * quantity}× {sub.name}
                        {sub.patties > 0 &&
                          ` (${sub.variantLabel}, ${sub.patties === 1 ? "1 medallón" : `${sub.patties} medallones`}, con papas)`}
                      </p>
                      {sub.description && <p className="text-sm text-ink-soft">{sub.description}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {product.variants.length > 1 ? (
              <section>
                <h3 className="mb-2 text-lg font-bold">Tamaño</h3>
                <SizePicker variants={product.variants} value={variant.id} onChange={setVariantId} />
              </section>
            ) : (
              <p className="flex items-baseline gap-2 text-lg font-extrabold tabular-nums">
                {formatARS(variant.price)}
                {variant.compareAtPrice && variant.compareAtPrice > variant.price && (
                  <span className="text-sm font-medium text-ink-muted line-through">
                    {formatARS(variant.compareAtPrice)}
                  </span>
                )}
              </p>
            )}

            {removable.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-lg font-bold">Sacale lo que no quieras</legend>
                <div className="flex flex-wrap gap-2">
                  {removable.map((mod) => {
                    const removed = removedIds.includes(mod.id);
                    const label = getCustomerChipLabel(mod);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        aria-pressed={removed}
                        aria-label={`Sacar ${label.toLowerCase()}`}
                        onClick={() => toggleRemoved(mod.id)}
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold transition-colors duration-150 motion-reduce:transition-none ${
                          removed
                            ? "border-danger bg-danger-tint text-danger line-through"
                            : "border-line-strong bg-surface hover:bg-sunken"
                        }`}
                      >
                        {removed ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <AddonPicker addons={available} value={requested} onChange={setAddons} />

            <div>
              <label htmlFor={commentId} className="mood-label">
                Comentario (opcional)
              </label>
              <textarea
                id={commentId}
                rows={2}
                maxLength={220}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ej: bien cocida, cortada al medio"
                className="mood-field resize-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
            <Stepper label={product.name} value={quantity} min={1} max={20} onChange={setQuantity} />
            <button type="submit" disabled={!canOrder} className="mood-btn flex-1 tabular-nums">
              {!settings.is_open
                ? "Local cerrado"
                : !product.is_available
                  ? "Agotado hoy"
                  : `Agregar · ${formatARS(lineTotal)}`}
            </button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
