"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, Search, Trash2 } from "lucide-react";
import { AddonPicker } from "@/components/shared/AddonPicker";
import { Stepper } from "@/components/shared/Stepper";
import { UndoBanner } from "@/components/UndoBanner";
import { getAvailableAddonsForProduct, type AddonRequest } from "@/lib/addons";
import { formatComboSummary } from "@/lib/combos";
import { formatARS } from "@/lib/format";
import type { AddonConfig, CategoryConfig, Product, ProductVariant } from "@/types/domain";

/**
 * Carga rápida del panel (mostrador y rondas de mesa): botonera sin fotos + líneas con cantidad,
 * agregados y nota. El precio que se ve es informativo: el servidor lo recalcula al guardar.
 */
export interface PanelCartLine {
  key: string;
  product: Product;
  variant: ProductVariant;
  quantity: number;
  comment: string;
  addons: AddonRequest[];
  open: boolean;
}

export function lineUnitPrice(line: PanelCartLine, addons: AddonConfig[]): number {
  const extra = line.addons.reduce((sum, req) => {
    const config = addons.find((a) => a.id === req.id);
    return sum + (config ? config.price * (req.quantity ?? 1) : 0);
  }, 0);
  return line.variant.price + extra;
}

export function cartTotal(lines: PanelCartLine[], addons: AddonConfig[]): number {
  return lines.reduce((sum, line) => sum + lineUnitPrice(line, addons) * line.quantity, 0);
}

/** Lo que espera la API (`items` de POST /api/orders y de `add_round`). */
export function toRequestItems(lines: PanelCartLine[]) {
  return lines.map((line) => ({
    productId: line.product.id,
    variantId: line.variant.id,
    quantity: line.quantity,
    comment: line.comment.trim(),
    addons: line.addons.length ? line.addons.map((a) => ({ id: a.id, quantity: a.quantity ?? 1 })) : undefined,
  }));
}

export function usePanelCart() {
  const [lines, setLines] = useState<PanelCartLine[]>([]);
  const [removed, setRemoved] = useState<{ line: PanelCartLine; index: number } | null>(null);

  const add = (product: Product, variant: ProductVariant) =>
    setLines((prev) => {
      // Se suma a una línea igual solo si está «limpia» (sin nota ni agregados)
      const same = prev.find(
        (l) => l.product.id === product.id && l.variant.id === variant.id && !l.comment && l.addons.length === 0
      );
      if (same) return prev.map((l) => (l === same ? { ...l, quantity: Math.min(30, l.quantity + 1) } : l));
      const key = `${product.id}__${variant.id}__${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      return [...prev, { key, product, variant, quantity: 1, comment: "", addons: [], open: false }];
    });

  const update = (key: string, patch: Partial<PanelCartLine>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const remove = (key: string) =>
    setLines((prev) => {
      const index = prev.findIndex((l) => l.key === key);
      if (index >= 0) setRemoved({ line: prev[index], index });
      return prev.filter((l) => l.key !== key);
    });

  const undo = () => {
    if (!removed) return;
    setLines((prev) => {
      const next = [...prev];
      next.splice(Math.min(next.length, removed.index), 0, removed.line);
      return next;
    });
    setRemoved(null);
  };

  const reset = () => {
    setLines([]);
    setRemoved(null);
  };

  return { lines, add, update, remove, undo, removed, dismissUndo: () => setRemoved(null), reset };
}

export type PanelCart = ReturnType<typeof usePanelCart>;

function shortVariant(variant: ProductVariant): string {
  const lower = variant.label.toLowerCase();
  if (lower.startsWith("simple")) return "S";
  if (lower.startsWith("doble")) return "D";
  if (lower.startsWith("triple")) return "T";
  if (lower.startsWith("cuádruple") || lower.startsWith("cuadruple")) return "C";
  return variant.label;
}

/** Botonera de productos (sin fotos): buscador, categorías y un botón por tamaño. */
export function ProductPad({
  products,
  categories,
  onAdd,
}: {
  products: Product[];
  categories: CategoryConfig[];
  onAdd: (product: Product, variant: ProductVariant) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const hasCombos = products.some((p) => p.category === "combos" && p.is_available);
  const names = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c.name]));
    map.set("combos", "Promos");
    return map;
  }, [categories]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) =>
        p.is_available &&
        (category === "all" || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q))
    );
  }, [products, category, query]);

  const chip = (id: string, label: string) => (
    <button
      key={id}
      type="button"
      aria-pressed={category === id}
      onClick={() => setCategory(id)}
      className={`min-h-11 rounded-full border px-3.5 text-sm font-bold transition-colors ${
        category === id ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink hover:bg-sunken"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      <label className="relative block">
        <span className="sr-only">Buscar producto</span>
        <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ink-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar producto"
          className="mood-field pl-10"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {chip("all", "Todo")}
        {hasCombos && chip("combos", "Promos")}
        {categories.map((c) => chip(c.id, c.name))}
      </div>
      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong p-4 text-center text-sm text-ink-soft">
          No hay productos disponibles con ese filtro.
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {visible.map((product) => (
            <li key={product.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="min-w-0 flex-1 basis-40">
                <p className="text-sm font-bold text-ink">{product.name}</p>
                <p className="text-xs text-ink-muted">
                  {product.combo_items?.length
                    ? formatComboSummary(product.combo_items, 1, products)
                    : names.get(product.category) ?? product.category}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {product.variants.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => onAdd(product, variant)}
                    aria-label={`Sumar ${product.name}${product.variants.length > 1 ? ` ${variant.label}` : ""}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 text-sm font-bold text-ink tabular-nums transition-colors hover:bg-orange"
                  >
                    {product.variants.length > 1 && <span className="text-orange-deep">{shortVariant(variant)}</span>}
                    {formatARS(variant.price)}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Líneas cargadas: cantidad, agregados (si el producto los acepta), nota y quitar con Deshacer. */
export function CartLines({
  cart,
  products,
  categories,
  addons,
  emptyText,
}: {
  cart: PanelCart;
  products: Product[];
  categories: CategoryConfig[];
  addons: AddonConfig[];
  emptyText: string;
}) {
  return (
    <div className="space-y-2">
      <UndoBanner
        message={cart.removed ? `Quitaste ${cart.removed.line.product.name}.` : null}
        onUndo={cart.undo}
        onDismiss={cart.dismissUndo}
      />
      {cart.lines.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong p-4 text-center text-sm text-ink-soft">
          {emptyText}
        </p>
      ) : (
        <ul className="space-y-2">
          {cart.lines.map((line) => {
            const offered = getAvailableAddonsForProduct(line.product, addons, categories);
            const extras = line.addons.length + (line.comment.trim() ? 1 : 0);
            const bodyId = `line-${line.key}`;
            return (
              <li key={line.key} className="rounded-xl border border-line bg-surface p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink">
                      {line.product.name}
                      {line.product.variants.length > 1 && (
                        <span className="font-semibold text-orange-deep"> · {line.variant.label}</span>
                      )}
                    </p>
                    {line.product.combo_items?.length ? (
                      <p className="text-xs text-ink-muted tabular-nums">
                        {formatComboSummary(line.product.combo_items, line.quantity, products)}
                      </p>
                    ) : null}
                    <p className="text-sm font-bold tabular-nums text-ink">
                      {formatARS(lineUnitPrice(line, addons) * line.quantity)}
                    </p>
                  </div>
                  <Stepper
                    label={line.product.name}
                    value={line.quantity}
                    min={1}
                    max={30}
                    onChange={(q) => cart.update(line.key, { quantity: q })}
                  />
                  <button
                    type="button"
                    onClick={() => cart.remove(line.key)}
                    aria-label={`Quitar ${line.product.name}`}
                    className="mood-icon-btn hover:border-danger hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-expanded={line.open}
                  aria-controls={bodyId}
                  onClick={() => cart.update(line.key, { open: !line.open })}
                  className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-orange-deep underline underline-offset-4"
                >
                  {offered.length > 0 ? "Agregados y nota" : "Nota"}
                  {extras > 0 && <span className="tabular-nums"> ({extras})</span>}
                  <ChevronDown className={`h-4 w-4 transition-transform ${line.open ? "rotate-180" : ""}`} />
                </button>
                {line.open && (
                  <div id={bodyId} className="mt-1 space-y-3">
                    <AddonPicker
                      legend="Agregados"
                      addons={offered}
                      value={line.addons}
                      onChange={(value) => cart.update(line.key, { addons: value })}
                    />
                    <label className="block">
                      <span className="mood-label">Nota para cocina</span>
                      <input
                        type="text"
                        maxLength={220}
                        value={line.comment}
                        onChange={(e) => cart.update(line.key, { comment: e.target.value })}
                        placeholder="Sin cebolla, bien cocida…"
                        className="mood-field"
                      />
                    </label>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
