"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { AddonPicker } from "@/components/shared/AddonPicker";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import { cartUnitPrice, type NewCartItem } from "@/components/store/cart";
import { ProductBadges, ProductPhoto } from "@/components/store/ProductVisuals";
import { SizePicker } from "@/components/store/SizePicker";
import { getAvailableAddonsForProduct, resolveOrderItemAddons, type AddonRequest } from "@/lib/addons";
import {
  doesProductIncludeFries,
  getCustomerChipLabel,
  getEffectiveProductModules,
} from "@/lib/burger-modules";
import { hasDistinctComboDescription, resolveComboComponents } from "@/lib/combos";
import { formatARS } from "@/lib/format";
import type { Product, StoreSettings } from "@/types/domain";

interface ProductDialogProps {
  product: Product | null;
  /** Tamaño ya elegido en el escenario. */
  initialVariantId?: string;
  allProducts: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onAddToCart: (item: NewCartItem) => void;
}

export function ProductDialog({
  product,
  initialVariantId,
  allProducts,
  settings,
  onClose,
  onAddToCart,
}: ProductDialogProps) {
  const initializedProductIdRef = useRef<string | null>(null);
  const commentId = useId();
  const [variantId, setVariantId] = useState("");
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [addons, setAddons] = useState<AddonRequest[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [comment, setComment] = useState("");

  // Se reinicia solo al abrir otro producto: el sondeo no pisa lo que el cliente está armando
  useEffect(() => {
    if (!product) {
      initializedProductIdRef.current = null;
      return;
    }
    if (initializedProductIdRef.current === product.id) return;
    initializedProductIdRef.current = product.id;
    setVariantId(initialVariantId || product.variants[0]?.id || "");
    setRemovedIds([]);
    setAddons([]);
    setQuantity(1);
    setComment("");
  }, [product, initialVariantId]);

  const variant = product?.variants.find((v) => v.id === variantId) ?? product?.variants[0] ?? null;
  const categories = settings.categories;
  const removable = getEffectiveProductModules(product, categories).filter(
    (m) => m.removableByCustomer !== false
  );
  const comboComponents = product?.combo_items?.length
    ? resolveComboComponents(product.combo_items, allProducts)
    : [];
  const available = product ? getAvailableAddonsForProduct(product, settings.addons, categories) : [];
  // Un agregado que se agotó con el diálogo abierto deja de contar
  const requested = addons.filter((a) => available.some((x) => x.id === a.id));
  const resolvedAddons = product
    ? resolveOrderItemAddons(product, requested, settings.addons, categories) ?? []
    : [];
  const lineTotal = variant ? cartUnitPrice({ variant, addons: resolvedAddons }) * quantity : 0;
  const showDescription =
    product &&
    (!comboComponents.length ||
      hasDistinctComboDescription(product.description, product.combo_items, allProducts));
  const canOrder = Boolean(product?.is_available) && settings.is_open;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!product || !variant || !canOrder) return;
    onAddToCart({
      product,
      variant,
      quantity,
      comment: comment.trim(),
      removedIngredients: removable.filter((m) => removedIds.includes(m.id)).map(getCustomerChipLabel),
      addons: resolvedAddons,
    });
    onClose();
  };

  return (
    <Sheet open={Boolean(product)} onClose={onClose} title={product?.name ?? ""} closeLabel="Cerrar detalle">
      {product && variant && (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-4 pt-3">
            <div>
              <ProductPhoto product={product} className="mx-auto h-48 max-w-full" />
              <div className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
                <ProductBadges product={product} />
              </div>
              {showDescription && <p className="mt-2 text-base text-ink-soft">{product.description}</p>}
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
                <SizePicker variants={product.variants} value={variant.id} onChange={setVariantId} tone="onPaper" />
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
                        onClick={() =>
                          setRemovedIds((prev) =>
                            removed ? prev.filter((id) => id !== mod.id) : [...prev, mod.id]
                          )
                        }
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
