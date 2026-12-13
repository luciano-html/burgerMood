import React from "react";
import { Check } from "lucide-react";
import { formatARS } from "@/lib/format";
import type { ProductVariant } from "@/types/domain";

interface SizePickerProps {
  variants: ProductVariant[];
  value: string;
  onChange: (variantId: string) => void;
}

/** Tamaños en filas: nombre a la izquierda, precio y tilde a la derecha. */
export function SizePicker({ variants, value, onChange }: SizePickerProps) {
  return (
    <div role="group" aria-label="Tamaño" className="space-y-2">
      {variants.map((variant) => {
        const active = variant.id === value;
        return (
          <button
            key={variant.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(variant.id)}
            className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border-2 px-4 text-left transition-colors duration-150 motion-reduce:transition-none ${
              active ? "border-orange-deep bg-orange-tint" : "border-line bg-surface hover:bg-sunken"
            }`}
          >
            <span className="font-bold">{variant.label}</span>
            <span className="inline-flex items-center gap-2 font-extrabold tabular-nums">
              {formatARS(variant.price)}
              <Check className={`h-4 w-4 ${active ? "" : "invisible"}`} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
