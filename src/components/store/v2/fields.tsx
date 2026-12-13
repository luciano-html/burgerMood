"use client";

import React, { useId } from "react";
import { Store, Truck } from "lucide-react";
import type { Checkout } from "@/components/store/hooks/useCheckout";

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

/** Campo con etiqueta y error debajo, igual en el checkout y en «Mis datos». */
export function Field({ label, error, className = "", ...input }: FieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mood-label">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mood-field ${className}`}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function FulfillmentToggle({ checkout }: { checkout: Checkout }) {
  const option = (value: "delivery" | "pickup", label: string, Icon: typeof Truck) => {
    const active = checkout.fulfillmentType === value;
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={() => checkout.setFulfillmentType(value)}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-bold ${
          active ? "bg-surface text-ink shadow-sm" : "text-ink-soft"
        }`}
      >
        <Icon className="h-4 w-4" />
        {label}
      </button>
    );
  };
  return (
    <div role="group" aria-label="Forma de entrega" className="grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1">
      {option("delivery", "Delivery", Truck)}
      {option("pickup", "Retiro", Store)}
    </div>
  );
}
