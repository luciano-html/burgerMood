"use client";

import React from "react";
import {
  CHEESE_TYPE_LABELS,
  CHEESE_TYPES,
  getModuleCheeseType,
  PATTY_TYPE_LABELS,
  PATTY_TYPES,
} from "@/lib/supplies";
import type { AddonConfig, CheeseType, PattyType, ProductIngredientModule } from "@/types/domain";

/**
 * Datos de una burger que usan el cierre y la tienda: tipo de medallón, qué agregados ofrece y
 * qué ingredientes se cuentan como queso.
 */
export function ProductStockFields({
  pattyType,
  onPattyType,
  addons,
  hidden,
  onHidden,
  modules,
  onCheese,
}: {
  pattyType: PattyType;
  onPattyType: (value: PattyType) => void;
  addons: AddonConfig[];
  hidden: string[];
  onHidden: (value: string[]) => void;
  modules: ProductIngredientModule[];
  onCheese: (moduleId: string, value: CheeseType | null) => void;
}) {
  // El cheddar por medallón ya tiene su propio control
  const others = modules.filter((m) => !m.isCheddarSlices && m.id !== "cheddar");

  return (
    <fieldset className="space-y-3 rounded-xl border border-line bg-surface p-3">
      <legend className="px-1 text-sm font-bold">Medallón, agregados y quesos</legend>
      <label className="block">
        <span className="mood-label">Tipo de medallón</span>
        <select className="mood-field" value={pattyType} onChange={(e) => onPattyType(e.target.value as PattyType)}>
          {PATTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {PATTY_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </label>

      {addons.length > 0 && (
        <div>
          <p className="mood-label">Agregados que ofrece</p>
          <div className="flex flex-wrap gap-x-4">
            {addons.map((addon) => (
              <label key={addon.id} className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-orange-deep"
                  checked={!hidden.includes(addon.id)}
                  onChange={(e) =>
                    onHidden(e.target.checked ? hidden.filter((id) => id !== addon.id) : [...hidden, addon.id])
                  }
                />
                {addon.name}
              </label>
            ))}
          </div>
        </div>
      )}

      {others.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {others.map((m) => {
            const inferred = getModuleCheeseType({ ...m, cheese_type: null });
            return (
              <label key={m.id} className="block">
                <span className="mood-label">Queso de «{m.name}»</span>
                <select
                  className="mood-field"
                  value={m.cheese_type ?? ""}
                  onChange={(e) => onCheese(m.id, (e.target.value || null) as CheeseType | null)}
                >
                  <option value="">
                    Automático ({inferred ? CHEESE_TYPE_LABELS[inferred] : "no es queso"})
                  </option>
                  {CHEESE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {CHEESE_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
