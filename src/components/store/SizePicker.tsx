import React from "react";
import { formatARS } from "@/lib/format";
import type { ProductVariant } from "@/types/domain";

interface SizePickerProps {
  variants: ProductVariant[];
  value: string;
  onChange: (variantId: string) => void;
  /** `onOrange`: sobre el escenario naranja. `onPaper`: dentro del diálogo. */
  tone: "onOrange" | "onPaper";
}

export function SizePicker({ variants, value, onChange, tone }: SizePickerProps) {
  const idle = tone === "onOrange" ? "border-transparent bg-surface" : "border-line bg-surface hover:bg-sunken";
  const active = tone === "onOrange" ? "border-ink bg-ink text-surface" : "border-orange-deep bg-orange-tint";

  return (
    <div role="group" aria-label="Tamaño" className="on-ink grid auto-cols-fr grid-flow-col gap-2">
      {variants.map((variant) => (
        <button
          key={variant.id}
          type="button"
          aria-pressed={variant.id === value}
          onClick={() => onChange(variant.id)}
          className={`flex min-h-14 flex-col items-center justify-center rounded-xl border-2 px-1 py-1.5 text-sm leading-tight transition-colors duration-200 motion-reduce:transition-none ${
            variant.id === value ? active : idle
          }`}
        >
          <span className="font-medium">{variant.label}</span>
          <span className="font-extrabold tabular-nums">{formatARS(variant.price)}</span>
        </button>
      ))}
    </div>
  );
}
