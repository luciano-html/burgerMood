"use client";

import React, { useId } from "react";
import { Check, X } from "lucide-react";
import { AddonPicker } from "@/components/shared/AddonPicker";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import type { CartItem, NewCartItem } from "@/components/store/cart";
import { useProductConfigurator } from "@/components/store/hooks/useProductConfigurator";
import { shortDescription } from "@/components/store/ProductCard";
import { hasArt, ProductArt, ProductBadges } from "@/components/store/ProductVisuals";
import { SizePicker } from "@/components/store/SizePicker";
import { doesProductIncludeFries, getCustomerChipLabel } from "@/lib/burger-modules";
import { formatARS } from "@/lib/format";
import type { Product, StoreSettings } from "@/types/domain";

interface ProductSheetV2Props {
  product: Product | null;
  /** Línea del carrito que se está editando. */
  editing: CartItem | null;
  allProducts: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onSubmit: (item: NewCartItem) => void;
}

export function ProductSheetV2({ product, editing, allProducts, settings, onClose, onSubmit }: ProductSheetV2Props) {
  const commentId = useId();
  const config = useProductConfigurator({ product, allProducts, settings, onAdd: onSubmit, initial: editing });
  const { variant, removable, removedIds, comboComponents, quantity } = config;

  return (
    <Sheet open={Boolean(product)} onClose={onClose} title="Armala a tu gusto" closeLabel="Cerrar detalle">
      {product && variant && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (config.add()) onClose();
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex items-center gap-4 bg-sunken p-4">
              {hasArt(product, allProducts) && (
                <ProductArt product={product} allProducts={allProducts} eager sizes="112px" className="h-28 w-28 shrink-0 rounded-xl" />
              )}
              <div className="min-w-0">
                <div className="mb-1 flex flex-wrap gap-1.5 empty:hidden">
                  <ProductBadges product={product} />
                </div>
                <h3 className="text-xl font-extrabold leading-tight">{product.name}</h3>
                <p className="mt-1 font-extrabold tabular-nums">{formatARS(variant.price)}</p>
              </div>
            </div>

            <div className="space-y-5 p-4">
              <div>
                {config.showDescription && <p className="text-ink-soft">{shortDescription(product)}</p>}
                <p className="mt-1 text-sm font-bold empty:hidden">
                  {[product.bread, doesProductIncludeFries(product, settings.categories) && "Incluye porción de papas"]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              {comboComponents.length > 0 && (
                <section>
                  <h4 className="text-lg font-bold">Qué trae</h4>
                  <ul className="mt-1 divide-y divide-line">
                    {comboComponents.map((sub, index) => (
                      <li key={`${sub.productId}-${sub.variantId}-${index}`} className="py-2 text-sm">
                        <p className="font-bold">
                          {sub.quantity * quantity}× {sub.name}
                          {sub.patties > 0 ? ` (${sub.variantLabel})` : ""}
                        </p>
                        {sub.description && <p className="text-ink-soft">{sub.description}</p>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {product.variants.length > 1 && (
                <section>
                  <h4 className="mb-2 text-lg font-bold">Tamaño</h4>
                  <SizePicker variants={product.variants} value={variant.id} onChange={config.setVariantId} />
                </section>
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
                          onClick={() => config.toggleRemoved(mod.id)}
                          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-bold ${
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

              <AddonPicker addons={config.available} value={config.requested} onChange={config.setAddons} />

              <div>
                <label htmlFor={commentId} className="mood-label">
                  ¿Alguna aclaración?
                </label>
                <textarea
                  id={commentId}
                  rows={2}
                  maxLength={220}
                  value={config.comment}
                  onChange={(e) => config.setComment(e.target.value)}
                  placeholder="Por ejemplo: cortada al medio"
                  className="mood-field resize-none"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
            <Stepper label={product.name} value={quantity} min={1} max={20} onChange={config.setQuantity} />
            <button type="submit" disabled={!config.canOrder} className="mood-btn flex-1 tabular-nums">
              {!settings.is_open
                ? "Local cerrado"
                : !product.is_available
                  ? "Agotado hoy"
                  : `${editing ? "Guardar" : "Agregar"} · ${formatARS(config.lineTotal)}`}
            </button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
