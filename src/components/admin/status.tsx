import React from "react";
import { ArrowRightLeft, Ban, Banknote, Check, Circle, CreditCard, Flame, Receipt, Users } from "lucide-react";
import type { PaymentMethod } from "@/types/domain";

/** Chips de estado y de medio de pago (DESIGN.md › Estados operativos): siempre color, ícono y palabra. */

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta / QR",
};

export const PAYMENT_METHODS: PaymentMethod[] = ["cash", "transfer", "card"];

// El medio de pago no es una etapa: va con ícono y palabra pero sin color, así el color queda para etapa y acción.
const PAYMENT_STYLE = {
  cash: { icon: Banknote, tone: "bg-sunken text-ink-soft" },
  transfer: { icon: ArrowRightLeft, tone: "bg-sunken text-ink-soft" },
  card: { icon: CreditCard, tone: "bg-sunken text-ink-soft" },
} as const;

const chip = "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold";

export function PaymentChip({ method, children }: { method: PaymentMethod; children?: React.ReactNode }) {
  const { icon: Icon, tone } = PAYMENT_STYLE[method] ?? PAYMENT_STYLE.cash;
  return (
    <span className={`${chip} ${tone}`}>
      <Icon className="h-3.5 w-3.5" />
      {PAYMENT_LABELS[method] ?? method}
      {children}
    </span>
  );
}

const STATE_STYLE = {
  free: { icon: Circle, tone: "border border-dashed border-line-strong bg-surface text-ink-soft", label: "Libre" },
  busy: { icon: Users, tone: "bg-info-tint text-info", label: "Ocupada" },
  bill: { icon: Receipt, tone: "bg-amber text-ink", label: "Pidió la cuenta" },
  kitchen: { icon: Flame, tone: "bg-orange-tint text-orange-deep", label: "En cocina" },
  served: { icon: Check, tone: "bg-done-tint text-done", label: "Servida" },
  voided: { icon: Ban, tone: "bg-voided-tint text-voided", label: "Anulada" },
} as const;

export type PanelState = keyof typeof STATE_STYLE;

export function StateChip({ state, children }: { state: PanelState; children?: React.ReactNode }) {
  const { icon: Icon, tone, label } = STATE_STYLE[state];
  return (
    <span className={`${chip} ${tone}`}>
      <Icon className="h-3.5 w-3.5" />
      {children ?? label}
    </span>
  );
}
