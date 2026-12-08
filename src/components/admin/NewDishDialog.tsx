"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ImagePlus, Minus, Plus, Sparkles, X } from "lucide-react";
import { ProductStockFields } from "@/components/admin/ProductStockFields";
import {
  buildDescriptionFromModules,
  PRESET_INGREDIENT_MODULES,
} from "@/lib/burger-modules";
import { STANDARD_BREAD_OPTIONS } from "@/lib/supplies";
import type {
  AddonConfig,
  CheeseType,
  PattyType,
  CategoryConfig,
  ProductCategory,
  ProductIngredientModule,
  ProductVariant,
} from "@/types/domain";

interface NewDishDialogProps {
  addons?: AddonConfig[];
  open: boolean;
  categories: CategoryConfig[];
  onClose: () => void;
  onCreated: () => void;
  onUnauthorized?: () => void;
}

export function NewDishDialog({
  addons = [],
  open,
  categories,
  onClose,
  onCreated,
  onUnauthorized,
}: NewDishDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const wasOpenRef = useRef(false);
  const titleId = useId();
  const nameId = useId();
  const catId = useId();
  const breadId = useId();
  const descId = useId();
  const singlePriceId = useId();
  const fileId = useId();

  const [name, setName] = useState("");
  const [pattyType, setPattyType] = useState<PattyType>("carne");
  const [hiddenAddons, setHiddenAddons] = useState<string[]>([]);
  const [cheeseByModule, setCheeseByModule] = useState<Record<string, CheeseType | null>>({});
  const [category, setCategory] = useState<ProductCategory>(categories[0]?.id ?? "titulares");
  const [bread, setBread] = useState("Pan Brioche");
  const [includesFries, setIncludesFries] = useState(true);
  const [cheddarPerPatty, setCheddarPerPatty] = useState(2);
  const [selectedModuleIds, setSelectedModuleIds] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [simplePrice, setSimplePrice] = useState("12500");
  const [doblePrice, setDoblePrice] = useState("14500");
  const [triplePrice, setTriplePrice] = useState("16000");
  const [cuadruplePrice, setCuadruplePrice] = useState("18000");
  const [singlePrice, setSinglePrice] = useState("9500");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!wasOpenRef.current) {
        wasOpenRef.current = true;
        setErrorMsg(null);
        if (!categories.some((c) => c.id === category)) {
          const fallbackCat = categories[0];
          setCategory(fallbackCat?.id ?? "titulares");
          setIncludesFries(fallbackCat ? fallbackCat.pricing_mode === "burgers" : true);
        }
      }
      if (!dialog.open) dialog.showModal();
    } else {
      wasOpenRef.current = false;
      if (dialog.open) dialog.close();
    }
  }, [open, categories, category]);

  // Fallback obligatorio (modern-web-guidance: light-dismiss-a-dialog)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (isDialogContent) return;
      dialog.close();
    };

    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, []);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === category) ?? categories[0],
    [categories, category]
  );
  const isSinglePrice = selectedCategory?.pricing_mode === "single";

  const nonCheddarPresets = useMemo(
    () => PRESET_INGREDIENT_MODULES.filter((p) => !p.isCheddarSlices),
    []
  );

  const builtModules = useMemo<ProductIngredientModule[]>(() => {
    if (isSinglePrice) return [];
    const list: ProductIngredientModule[] = [];
    if (cheddarPerPatty > 0) {
      list.push({
        id: "cheddar",
        name: "Fetas de cheddar",
        quantity: cheddarPerPatty,
        scaleWithPatties: true,
        isCheddarSlices: true,
        removableByCustomer: true,
      });
    }
    for (const preset of nonCheddarPresets) {
      if (selectedModuleIds.includes(preset.id)) {
        list.push({ ...preset, ...(cheeseByModule[preset.id] ? { cheese_type: cheeseByModule[preset.id] } : {}) });
      }
    }
    return list;
  }, [isSinglePrice, cheddarPerPatty, nonCheddarPresets, selectedModuleIds, cheeseByModule]);

  const handleCategorySelect = (nextCat: string) => {
    setCategory(nextCat);
    const catCfg = categories.find((c) => c.id === nextCat);
    if (nextCat === "papas" || catCfg?.pricing_mode === "single") {
      setIncludesFries(false);
      setBread("");
    } else {
      setIncludesFries(true);
      if (!bread.trim()) setBread("Pan Brioche");
    }
  };

  const togglePreset = (id: string) => {
    setSelectedModuleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerateDescription = () => {
    const generated = buildDescriptionFromModules(
      isSinglePrice ? null : bread || null,
      builtModules,
      includesFries
    );
    if (generated) setDescription(generated);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("La imagen no puede superar los 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setName("");
    setPattyType("carne");
    setHiddenAddons([]);
    setCheeseByModule({});
    setCategory(categories[0]?.id ?? "titulares");
    setBread("Pan Brioche");
    setIncludesFries(true);
    setCheddarPerPatty(2);
    setSelectedModuleIds([]);
    setDescription("");
    setSimplePrice("12500");
    setDoblePrice("14500");
    setTriplePrice("16000");
    setCuadruplePrice("18000");
    setSinglePrice("9500");
    setImageDataUrl(null);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const variants: ProductVariant[] = isSinglePrice
      ? [
          {
            id: category === "papas" ? "bandeja" : "unico",
            label: category === "papas" ? "Bandeja" : "Precio",
            patties: 0,
            price: Number(singlePrice) || 0,
          },
        ]
      : [
          { id: "simple", label: "Simple", patties: 1, price: Number(simplePrice) || 0 },
          { id: "doble", label: "Doble", patties: 2, price: Number(doblePrice) || 0 },
          { id: "triple", label: "Triple", patties: 3, price: Number(triplePrice) || 0 },
          { id: "cuadruple", label: "Cuádruple", patties: 4, price: Number(cuadruplePrice) || 0 },
        ].filter((v) => v.price > 0);

    const finalDesc =
      description.trim() ||
      (!isSinglePrice
        ? buildDescriptionFromModules(bread || null, builtModules, includesFries)
        : "");

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          category,
          bread: isSinglePrice ? null : bread.trim() || null,
          includes_fries: isSinglePrice ? false : includesFries,
          ingredients: isSinglePrice ? [] : builtModules,
          ...(isSinglePrice ? {} : { patty_type: pattyType, hidden_addons: hiddenAddons }),
          trays_per_unit: category === "papas" ? 1 : 0,
          description: finalDesc,
          imageDataUrl,
          variants,
        }),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar el plato.");
      }
      resetForm();
      onCreated();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error al crear plato.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-full max-w-xl rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[90dvh] flex-col">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id={titleId} className="text-base font-extrabold text-ink">
            Cargar nuevo plato modular
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar cargar plato"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-paper text-ink hover:border-line-strong"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={nameId} className="mb-1 block text-xs font-bold text-ink-soft">
                Nombre del plato
              </label>
              <input
                id={nameId}
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Dybala o Sánguche de Milanesa"
                className="w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong min-h-11 "
              />
            </div>

            <div>
              <label htmlFor={catId} className="mb-1 block text-xs font-bold text-ink-soft">
                Categoría
              </label>
              <select
                id={catId}
                value={category}
                onChange={(e) => handleCategorySelect(e.target.value)}
                className="w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink focus:border-line-strong min-h-11 "
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!isSinglePrice && (
            <div className="space-y-3 rounded-xl border border-line bg-paper p-3.5">
              <div>
                <label htmlFor={breadId} className="mb-1.5 block text-xs font-bold text-ink-soft">
                  1. Pan de la burger (para conteo de cierre)
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {STANDARD_BREAD_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setBread(option)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition min-h-11 ${
                        bread.trim().toLowerCase() === option.toLowerCase()
                          ? "border-orange-deep bg-orange-tint text-ink"
                          : "border-line bg-surface text-ink-soft hover:border-line-strong"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                <input
                  id={breadId}
                  type="text"
                  value={bread}
                  onChange={(e) => setBread(e.target.value)}
                  placeholder="Pan Brioche / Pan Artesano Bimbo"
                  className="w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-line-strong min-h-11 "
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2">
                  <div>
                    <span className="block text-xs font-bold text-ink">
                      Fetas cheddar / med.
                    </span>
                    <span className="text-xs text-ink-soft">Para cierre de caja</span>
                  </div>
                  <div className="flex items-center rounded-lg border border-line bg-paper">
                    <button
                      type="button"
                      onClick={() => setCheddarPerPatty((n) => Math.max(0, n - 1))}
                      aria-label="Restar cheddar"
                      className="flex h-11 w-11 items-center justify-center text-ink-soft hover:text-ink"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center font-mono text-xs font-extrabold text-orange-deep tabular-nums">
                      {cheddarPerPatty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCheddarPerPatty((n) => Math.min(8, n + 1))}
                      aria-label="Sumar cheddar"
                      className="flex h-11 w-11 items-center justify-center text-ink-soft hover:text-ink"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIncludesFries((v) => !v)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold min-h-11 ${
                    includesFries
                      ? "border-done bg-done-tint text-done"
                      : "border-line bg-surface text-ink-soft"
                  }`}
                >
                  <span>Incluye porción de papas</span>
                  {includesFries && <Check className="h-3.5 w-3.5 text-done" />}
                </button>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold text-ink-soft">
                  2. Elegí los módulos propios de la burger
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {nonCheddarPresets.map((preset) => {
                    const selected = selectedModuleIds.includes(preset.id);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => togglePreset(preset.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition min-h-11 ${
                          selected
                            ? "border-orange-deep bg-orange-tint text-ink"
                            : "border-line bg-surface text-ink-soft hover:border-line-strong"
                        }`}
                      >
                        {selected && <Check className="h-3 w-3 text-orange-deep" />}
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {!isSinglePrice && (
            <ProductStockFields
              pattyType={pattyType}
              onPattyType={setPattyType}
              addons={addons}
              hidden={hiddenAddons}
              onHidden={setHiddenAddons}
              modules={builtModules}
              onCheese={(id, value) => setCheeseByModule((prev) => ({ ...prev, [id]: value }))}
            />
          )}

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor={descId} className="text-xs font-bold text-ink-soft">
                Descripción (si la dejás vacía en burgers se arma sola con los módulos)
              </label>
              {!isSinglePrice && (
                <button
                  type="button"
                  onClick={handleGenerateDescription}
                  className="inline-flex items-center gap-1 text-xs font-bold text-orange-deep hover:underline min-h-11"
                >
                  <Sparkles className="h-3 w-3" />
                  Autocompletar
                </button>
              )}
            </div>
            <textarea
              id={descId}
              rows={2}
              required={isSinglePrice}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Pan brioche, blend smash, cheddar fundido, cebolla crispy..."
              className="w-full resize-none rounded-xl border border-line-strong bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong "
            />
          </div>

          {isSinglePrice ? (
            <div>
              <label
                htmlFor={singlePriceId}
                className="mb-1 block text-xs font-bold text-ink-soft"
              >
                Precio único (ARS)
              </label>
              <input
                id={singlePriceId}
                type="number"
                min={0}
                step="any"
                required
                value={singlePrice}
                onChange={(e) => setSinglePrice(e.target.value)}
                className="w-full rounded-xl border border-line-strong bg-white px-3 py-2 font-mono text-sm font-bold text-orange-deep focus:border-line-strong  tabular-nums min-h-11"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-ink-soft">
                Precios por tamaño (dejá en 0 si no aplica esa variante)
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Simple", value: simplePrice, set: setSimplePrice },
                  { label: "Doble", value: doblePrice, set: setDoblePrice },
                  { label: "Triple", value: triplePrice, set: setTriplePrice },
                  { label: "Cuádruple", value: cuadruplePrice, set: setCuadruplePrice },
                ].map((slot) => (
                  <label
                    key={slot.label}
                    className="flex flex-col gap-1 rounded-xl border border-line bg-paper p-2.5 text-xs"
                  >
                    <span className="font-bold text-ink-soft">{slot.label}</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={slot.value}
                      onChange={(e) => slot.set(e.target.value)}
                      className="w-full rounded-lg border border-line-strong bg-surface px-2 py-1 font-mono text-sm font-bold text-orange-deep focus:border-line-strong  tabular-nums min-h-11"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor={fileId}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-paper p-4 text-center transition hover:border-line-strong"
            >
              {imageDataUrl ? (
                <img
                  src={imageDataUrl}
                  alt="Vista previa del plato"
                  className="h-28 w-28 rounded-xl object-cover"
                />
              ) : (
                <ImagePlus className="h-6 w-6 text-orange-deep" />
              )}
              <span className="text-xs font-bold text-ink">
                {imageDataUrl ? "Cambiar foto seleccionada" : "Seleccionar foto HD del plato"}
              </span>
              <span className="text-xs text-ink-soft">
                JPG, PNG o WebP (si no cargás una, usa foto por defecto)
              </span>
              <input
                id={fileId}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-danger bg-danger-tint p-3 text-xs font-semibold text-danger">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line bg-paper px-4 py-2.5 text-xs font-bold text-ink-soft hover:text-ink min-h-11"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-orange px-4 py-2.5 text-xs font-extrabold text-ink hover:bg-orange-hover disabled:opacity-50 min-h-11"
          >
            {saving ? "Guardando..." : "Publicar plato en la carta"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
