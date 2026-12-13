"use client";

import { useEffect, useRef, useState } from "react";
import { cartUnitPrice, type CartItem, type NewCartItem } from "@/components/store/cart";
import { getAvailableAddonsForProduct, resolveOrderItemAddons, type AddonRequest } from "@/lib/addons";
import { getCustomerChipLabel, getEffectiveProductModules } from "@/lib/burger-modules";
import { hasDistinctComboDescription, resolveComboComponents } from "@/lib/combos";
import type { Product, StoreSettings } from "@/types/domain";

/** ¿Hay algo para elegir? Si no, el «+» de la carta puede agregar directo. */
export function needsConfiguration(product: Product, settings: StoreSettings): boolean {
  return (
    product.variants.length > 1 ||
    Boolean(product.combo_items?.length) ||
    getAvailableAddonsForProduct(product, settings.addons, settings.categories).length > 0 ||
    getEffectiveProductModules(product, settings.categories).some((m) => m.removableByCustomer !== false)
  );
}

interface ConfiguratorOptions {
  product: Product | null;
  allProducts: Product[];
  settings: StoreSettings;
  onAdd: (item: NewCartItem) => void;
  /** Línea que se está editando: el formulario arranca con sus elecciones. */
  initial?: CartItem | null;
}

/** Lo que el cliente está armando: tamaño, quitas, agregados, cantidad y comentario. */
export function useProductConfigurator({ product, allProducts, settings, onAdd, initial }: ConfiguratorOptions) {
  const initializedProductIdRef = useRef<string | null>(null);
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
    const identity = `${product.id}|${initial?.key ?? ""}`;
    if (initializedProductIdRef.current === identity) return;
    initializedProductIdRef.current = identity;
    setVariantId(initial?.variant.id ?? product.variants[0]?.id ?? "");
    setRemovedIds(
      initial
        ? getEffectiveProductModules(product, settings.categories)
            .filter((m) => initial.removedIngredients.includes(getCustomerChipLabel(m)))
            .map((m) => m.id)
        : []
    );
    setAddons(initial?.addons.map((x) => ({ id: x.id, quantity: x.quantity })) ?? []);
    setQuantity(initial?.quantity ?? 1);
    setComment(initial?.comment ?? "");
  }, [product, initial, settings.categories]);

  const variant = product?.variants.find((v) => v.id === variantId) ?? product?.variants[0] ?? null;
  const categories = settings.categories;
  const removable = product
    ? getEffectiveProductModules(product, categories).filter((m) => m.removableByCustomer !== false)
    : [];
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
  const showDescription = Boolean(
    product &&
      (!comboComponents.length ||
        hasDistinctComboDescription(product.description, product.combo_items, allProducts))
  );
  const canOrder = Boolean(product?.is_available) && settings.is_open;

  const toggleRemoved = (id: string) =>
    setRemovedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  /** Devuelve `false` si no se pudo agregar (cerrado o agotado). */
  const add = (): boolean => {
    if (!product || !variant || !canOrder) return false;
    onAdd({
      product,
      variant,
      quantity,
      comment: comment.trim(),
      removedIngredients: removable.filter((m) => removedIds.includes(m.id)).map(getCustomerChipLabel),
      addons: resolvedAddons,
    });
    return true;
  };

  return {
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
  };
}
