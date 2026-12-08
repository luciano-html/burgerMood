"use client";

import React from "react";
import { Check, Plus } from "lucide-react";
import { Stepper } from "@/components/shared/Stepper";
import { MAX_ADDON_QUANTITY, MAX_ADDONS_PER_ITEM, type AddonRequest } from "@/lib/addons";
import { formatARS } from "@/lib/format";
import type { AddonConfig } from "@/types/domain";

interface AddonPickerProps {
  /** Los que ofrece el producto: `getAvailableAddonsForProduct`. */
  addons: AddonConfig[];
  value: AddonRequest[];
  onChange: (value: AddonRequest[]) => void;
  /** Título del grupo. En la tienda «Sumale»; en el panel, «Agregados». */
  legend?: string;
}

/** Chips de agregados con precio. Al elegir uno aparece la cantidad (1 a 5) por unidad del producto. */
export function AddonPicker({ addons, value, onChange, legend = "Sumale" }: AddonPickerProps) {
  if (addons.length === 0) return null;

  const setQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) return onChange(value.filter((a) => a.id !== id));
    onChange(
      value.some((a) => a.id === id)
        ? value.map((a) => (a.id === id ? { id, quantity } : a))
        : [...value, { id, quantity }]
    );
  };
  const full = value.length >= MAX_ADDONS_PER_ITEM;

  return (
    <fieldset>
      <legend className={legend === "Sumale" ? "mb-2 text-lg font-bold" : "mb-2 text-sm font-bold"}>{legend}</legend>
      <ul className="flex flex-wrap gap-2">
        {addons.map((addon) => {
          const quantity = value.find((a) => a.id === addon.id)?.quantity ?? 0;
          const selected = quantity > 0;
          return (
            <li key={addon.id} className={selected ? "flex w-full items-center justify-between gap-2" : "flex"}>
              <button
                type="button"
                aria-pressed={selected}
                disabled={!selected && full}
                onClick={() => setQuantity(addon.id, selected ? 0 : 1)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-left text-sm font-bold transition-colors duration-150 motion-reduce:transition-none ${
                  selected
                    ? "border-ink bg-ink text-surface"
                    : "border-line-strong bg-surface text-ink hover:bg-sunken disabled:border-dashed disabled:text-ink-muted"
                }`}
              >
                {selected ? <Check className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0" />}
                <span>
                  {addon.name} · <span className="tabular-nums">{formatARS(addon.price)}</span>
                </span>
              </button>
              {selected && (
                <Stepper
                  label={addon.name}
                  value={quantity}
                  min={0}
                  max={MAX_ADDON_QUANTITY}
                  onChange={(q) => setQuantity(addon.id, q)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
