import React from "react";
import { Minus, Plus } from "lucide-react";

interface StepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Qué se está contando: «Persa», «Huevo». */
  label: string;
}

export function Stepper({ value, min, max, onChange, label }: StepperProps) {
  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Restar ${label}`}
        className="mood-icon-btn"
      >
        <Minus className="h-4 w-4" />
      </button>
      <output aria-live="polite" className="min-w-7 text-center text-base font-extrabold tabular-nums">
        {value}
      </output>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Sumar ${label}`}
        className="mood-icon-btn"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
