"use client";

import { useMemo, useState } from "react";
import { Check, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { UndoBanner } from "@/components/UndoBanner";
import { EditProductDialog } from "@/components/admin/EditProductDialog";
import { NewComboDialog } from "@/components/admin/NewComboDialog";
import { NewDishDialog } from "@/components/admin/NewDishDialog";
import { doesProductIncludeFries, getEffectiveProductModules } from "@/lib/burger-modules";
import { formatComboSummary, hasDistinctComboDescription } from "@/lib/combos";
import type { CategoryConfig, Product, ProductVariant, StoreSettings } from "@/types/domain";

export function MenuEditor({
  products,
  categories,
  addons,
  onSaved,
  onUnauthorized,
}: {
  products: Product[];
  categories: CategoryConfig[];
  addons: StoreSettings["addons"];
  onSaved: () => void;
  onUnauthorized: () => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, ProductVariant[]>>({});
  const [savedId, setSavedId] = useState<string | null>(null);
  const [newDishOpen, setNewDishOpen] = useState(false);
  const [newComboOpen, setNewComboOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletedProductUndo, setDeletedProductUndo] = useState<Product | null>(null);

  const categoryIdSet = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);

  const comboProducts = useMemo(
    () => products.filter((p) => p.category === "combos"),
    [products]
  );

  const uncategorizedProducts = useMemo(
    () =>
      products.filter(
        (p) => p.category !== "combos" && !categoryIdSet.has(p.category)
      ),
    [products, categoryIdSet]
  );

  const visibleProducts = useMemo(() => {
    if (categoryFilter === "all") return products;
    if (categoryFilter === "__uncategorized__") return uncategorizedProducts;
    return products.filter((p) => p.category === categoryFilter);
  }, [products, categoryFilter, uncategorizedProducts]);

  const getVariants = (product: Product) => drafts[product.id] ?? product.variants;

  const handlePriceChange = (product: Product, variantId: string, newPrice: number) => {
    const current = getVariants(product);
    const updated = current.map((v) =>
      v.id === variantId ? { ...v, price: Math.max(0, newPrice) } : v
    );
    setDrafts((prev) => ({ ...prev, [product.id]: updated }));
  };

  const handleToggleAvailable = async (product: Product) => {
    const res = await fetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ is_available: !product.is_available }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    onSaved();
  };

  const handleChangeCategory = async (product: Product, nextCatId: string) => {
    if (!nextCatId || nextCatId === product.category) return;
    const res = await fetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ category: nextCatId }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      onSaved();
    }
  };

  const handleSavePrices = async (product: Product) => {
    const variants = getVariants(product);
    const res = await fetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ variants }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
      setSavedId(product.id);
      onSaved();
      window.setTimeout(() => setSavedId(null), 2000);
    }
  };

  const handleDeleteDish = async (product: Product) => {
    const snapshot: Product = { ...product, variants: product.variants.map((v) => ({ ...v })) };
    setDeletingId(product.id);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
        headers: {
        },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (res.ok) {
        setConfirmDeleteId(null);
        setDeletedProductUndo(snapshot);
        onSaved();
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleUndoDeleteProduct = async () => {
    if (!deletedProductUndo) return;
    const toRestore = deletedProductUndo;
    setDeletedProductUndo(null);
    const res = await fetch("/api/products/restore", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ product: toRestore }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      onSaved();
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-ink tabular-nums">
            Control rápido de stock, receta modular y combos ({products.length} ítems)
          </h2>
          <p className="text-xs text-ink-soft">
            Los combos aparecen primeros en la tienda. Todos los cambios impactan en vivo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNewComboOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-orange-deep bg-orange-tint px-4 py-2.5 text-xs font-extrabold text-orange-deep transition hover:bg-orange hover:text-ink min-h-11"
          >
            <Sparkles className="h-4 w-4" />
            Crear combo
          </button>

          <button
            type="button"
            onClick={() => setNewDishOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-orange px-4 py-2.5 text-xs font-extrabold text-ink transition hover:bg-orange-hover min-h-11"
          >
            <Plus className="h-4 w-4" />
            Cargar plato
          </button>
        </div>
      </div>

      <UndoBanner
        message={
          deletedProductUndo
            ? `Borraste "${deletedProductUndo.name}" de la carta.`
            : null
        }
        onUndo={() => void handleUndoDeleteProduct()}
        onDismiss={() => setDeletedProductUndo(null)}
      />

      {/* Filtro rápido por categoría */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`rounded-full border px-3 py-1.5 text-xs font-bold transition tabular-nums min-h-11 ${
            categoryFilter === "all"
              ? "border-orange-deep bg-orange-tint text-ink"
              : "border-line bg-surface text-ink-soft hover:border-line-strong"
          }`}
        >
          Todas ({products.length})
        </button>

        {comboProducts.length > 0 && (
          <button
            type="button"
            onClick={() => setCategoryFilter("combos")}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition tabular-nums min-h-11 ${
              categoryFilter === "combos"
                ? "border-orange-deep bg-orange-tint text-ink"
                : "border-line bg-surface text-orange-deep hover:border-line-strong"
            }`}
          >
            Combos ({comboProducts.length})
          </button>
        )}

        {categories.map((cat) => {
          const count = products.filter((p) => p.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition tabular-nums min-h-11 ${
                categoryFilter === cat.id
                  ? "border-orange-deep bg-orange-tint text-ink"
                  : "border-line bg-surface text-ink-soft hover:border-line-strong"
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}

        {uncategorizedProducts.length > 0 && (
          <button
            type="button"
            onClick={() => setCategoryFilter("__uncategorized__")}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition tabular-nums min-h-11 ${
              categoryFilter === "__uncategorized__"
                ? "border-warn bg-warn-tint text-warn"
                : "border-warn bg-warn-tint text-warn"
            }`}
          >
            Sin categoría ({uncategorizedProducts.length})
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {visibleProducts.map((product) => {
          const variants = getVariants(product);
          const isCombo = product.category === "combos";
          const isOrphan = !isCombo && !categoryIdSet.has(product.category);
          const confirmingDelete = confirmDeleteId === product.id;
          const productModules = getEffectiveProductModules(product, categories);
          const cheddarMod = productModules.find(
            (m) => m.isCheddarSlices || m.id === "cheddar"
          );
          const includesFries = doesProductIncludeFries(product, categories);

          return (
            <div
              key={product.id}
              className="rounded-2xl border border-line bg-surface p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-extrabold text-ink">{product.name}</h3>
                      {isCombo && (
                        <span className="rounded border border-orange-deep bg-orange-tint px-1.5 py-0.5 text-xs font-extrabold uppercase text-orange-deep">
                          Combo
                        </span>
                      )}
                    </div>
                    {isCombo ? (
                      <div className="mt-0.5 space-y-0.5 text-xs">
                        {product.combo_items?.length ? (
                          <p className="font-semibold text-orange-deep tabular-nums">
                            Incluye: {formatComboSummary(product.combo_items, 1, products)}
                          </p>
                        ) : null}
                        {hasDistinctComboDescription(
                          product.description,
                          product.combo_items,
                          products
                        ) && <p className="text-ink-soft">{product.description}</p>}
                      </div>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Categoría de ${product.name}`}
                          value={isOrphan ? "" : product.category}
                          onChange={(e) => void handleChangeCategory(product, e.target.value)}
                          className="rounded-lg border border-line-strong bg-white px-2 py-1 text-xs font-bold text-ink-soft focus:border-line-strong min-h-11 "
                        >
                          {isOrphan && (
                            <option value="" disabled>
                              Sin categoría — asignar...
                            </option>
                          )}
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <span className="text-xs text-ink-soft tabular-nums">
                          {product.bread ? `· ${product.bread}` : "· Sin pan"}
                          {cheddarMod ? ` · ${cheddarMod.quantity} cheddar/med.` : ""}
                          {includesFries ? " · Con papas" : ""}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingProduct(product)}
                    className="inline-flex items-center gap-1 rounded-lg border border-line-strong bg-paper px-2.5 py-1.5 text-xs font-bold text-ink transition hover:border-line-strong min-h-11"
                  >
                    <Pencil className="h-3.5 w-3.5 text-orange-deep" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleAvailable(product)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition min-h-11 ${
                      product.is_available
                        ? "border-done bg-done-tint text-done"
                        : "border-danger bg-danger-tint text-danger"
                    }`}
                  >
                    {product.is_available ? "Disponible" : "Pausado"}
                  </button>
                </div>
              </div>

              {!isCombo && productModules.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {productModules.map((modItem) => (
                    <span
                      key={modItem.id}
                      className="rounded-md border border-line bg-paper px-2 py-0.5 text-xs font-semibold text-ink-soft tabular-nums"
                    >
                      {modItem.isCheddarSlices
                        ? `${modItem.quantity}x Cheddar/med.`
                        : modItem.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {variants.map((v) => (
                  <label
                    key={v.id}
                    className="flex flex-col gap-1 rounded-xl border border-line bg-paper p-2.5 text-xs"
                  >
                    <span className="font-bold text-ink-soft">{v.label}</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={v.price === 0 ? "" : v.price}
                      placeholder="0"
                      onChange={(e) => handlePriceChange(product, v.id, Number(e.target.value))}
                      className="w-full rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 font-mono text-sm font-bold text-ink focus:border-line-strong  tabular-nums min-h-11"
                    />
                  </label>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {confirmingDelete ? (
                    <>
                      <button
                        type="button"
                        disabled={deletingId === product.id}
                        onClick={() => void handleDeleteDish(product)}
                        className="rounded-lg border border-danger bg-danger-tint px-2.5 py-1.5 text-xs font-extrabold text-danger hover:bg-danger-tint disabled:opacity-50 min-h-11"
                      >
                        {deletingId === product.id ? "Borrando..." : "Confirmar borrado"}
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === product.id}
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs font-bold text-ink-soft hover:text-ink min-h-11"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(product.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs font-bold text-ink-soft transition hover:border-danger hover:text-danger min-h-11"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {isCombo ? "Borrar combo" : "Borrar plato"}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {savedId === product.id && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-done">
                      <Check className="h-3.5 w-3.5" />
                      Precio actualizado
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSavePrices(product)}
                    className="rounded-xl bg-sunken px-3.5 py-2 text-xs font-bold text-ink ring-1 ring-line-strong transition hover:bg-orange hover:text-ink hover:ring-orange-deep min-h-11"
                  >
                    Guardar precios
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <NewDishDialog
        addons={addons}
        open={newDishOpen}
        categories={categories}
        onClose={() => setNewDishOpen(false)}
        onCreated={onSaved}
        onUnauthorized={onUnauthorized}
      />

      <NewComboDialog
        open={newComboOpen}
        products={products}
        onClose={() => setNewComboOpen(false)}
        onCreated={onSaved}
        onUnauthorized={onUnauthorized}
      />

      <EditProductDialog
        addons={addons}
        product={editingProduct}
        allProducts={products}
        categories={categories}
        onClose={() => setEditingProduct(null)}
        onSaved={() => {
          if (editingProduct) {
            setDrafts((prev) => {
              const next = { ...prev };
              delete next[editingProduct.id];
              return next;
            });
          }
          onSaved();
        }}
        onUnauthorized={onUnauthorized}
      />
    </section>
  );
}
