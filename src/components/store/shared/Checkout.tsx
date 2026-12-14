"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Send } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { cartUnitPrice, type CartItem } from "@/components/store/cart";
import type { Checkout, CheckoutField } from "@/components/store/hooks/useCheckout";
import { Field, FulfillmentToggle } from "@/components/store/v2/fields";
import { formatARS } from "@/lib/format";
import type { StoreSettings } from "@/types/domain";

interface CheckoutFlowProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  checkout: Checkout;
  settings: StoreSettings;
}

const STEPS: { title: string; fields: CheckoutField[] }[] = [
  { title: "Datos personales", fields: ["name", "phone"] },
  { title: "Entrega y pago", fields: ["address", "cash"] },
];

export function CheckoutFlow({ open, onClose, cart, checkout, settings }: CheckoutFlowProps) {
  const [step, setStep] = useState(0);
  const wasOpenRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const { errors, delivery, total, clearErrors } = checkout;

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setStep(0);
      clearErrors();
    }
    wasOpenRef.current = open;
  }, [open, clearErrors]);

  useEffect(() => {
    formRef.current?.querySelector("[data-body]")?.scrollTo({ top: 0 });
  }, [step]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = checkout.validate(STEPS[step].fields);
    checkout.setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    if (step === 0) setStep(1);
    else void checkout.send();
  };

  const payment = (value: "transfer" | "cash", label: string) => (
    <button
      type="button"
      aria-pressed={checkout.paymentMethod === value}
      onClick={() => checkout.setPaymentMethod(value)}
      className={`min-h-12 rounded-lg border-2 text-sm font-bold transition-[background-color,transform] active:scale-[0.97] ${
        checkout.paymentMethod === value ? "border-orange-deep bg-orange-tint" : "border-line bg-surface hover:bg-sunken"
      }`}
    >
      {label}
    </button>
  );

  return (
    <Sheet open={open} onClose={onClose} title="Terminar el pedido" closeLabel="Cerrar pedido" className="tc-modal">
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        <ol aria-label="Pasos" className="flex gap-4 border-b border-line px-4 py-2 text-xs">
          {STEPS.map((s, i) => (
            <li key={s.title} aria-current={i === step ? "step" : undefined} className={i === step ? "font-extrabold" : "text-ink-muted"}>
              {i + 1}. {s.title}
            </li>
          ))}
        </ol>

        <div data-body className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {step === 0 && (
            <>
              <Field
                label="Nombre y apellido"
                name="name"
                autoComplete="name"
                placeholder="Ej: Lucas Gómez"
                value={checkout.customerName}
                onChange={(e) => checkout.setCustomerName(e.target.value)}
                error={errors.name}
              />
              <Field
                label="Teléfono (WhatsApp)"
                type="tel"
                name="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="342 512 3456"
                value={checkout.customerPhone}
                onChange={(e) => checkout.setCustomerPhone(e.target.value)}
                error={errors.phone}
              />
            </>
          )}

          {step === 1 && (
            <>
              <FulfillmentToggle checkout={checkout} />
              {delivery ? (
                <>
                  <Field
                    label="Dirección exacta"
                    name="street-address"
                    autoComplete="street-address"
                    placeholder="Calle y altura"
                    value={checkout.address}
                    onChange={(e) => checkout.setAddress(e.target.value)}
                    error={errors.address}
                  />
                  <Field
                    label="Referencias para el cadete (opcional)"
                    placeholder="Casa de rejas negras, timbre 2"
                    value={checkout.addressNotes}
                    onChange={(e) => checkout.setAddressNotes(e.target.value)}
                  />
                </>
              ) : (
                <p className="text-sm text-ink-soft">Retirás en {settings.pickup_address}.</p>
              )}

              <div role="group" aria-label="Medio de pago" className="grid grid-cols-2 gap-2">
                {payment("transfer", "Transferencia")}
                {payment("cash", "Efectivo")}
              </div>
              {checkout.paymentMethod === "transfer" ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-line px-3.5 py-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink-soft">Alias (mandás el comprobante por WhatsApp)</p>
                    <p className="break-all font-mono text-sm font-bold">{settings.transfer_alias}</p>
                  </div>
                  <button type="button" onClick={checkout.copyAlias} className="mood-btn-2 shrink-0">
                    {checkout.copiedAlias ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {checkout.copiedAlias ? "Copiado" : "Copiar"}
                  </button>
                </div>
              ) : (
                <>
                  <Field
                    label="¿Con cuánto pagás? (opcional)"
                    inputMode="numeric"
                    placeholder={`Ej: ${total}`}
                    value={checkout.cashTendered}
                    onChange={(e) => checkout.setCashTendered(e.target.value)}
                    error={errors.cash}
                  />
                  {checkout.changeAmount > 0 && (
                    <p className="text-sm text-ink-soft tabular-nums">Vuelto estimado: {formatARS(checkout.changeAmount)}</p>
                  )}
                </>
              )}

              <ul className="divide-y divide-line border-y border-line">
                {cart.map((item) => (
                  <li key={item.key} className="flex justify-between gap-3 py-2 text-sm">
                    <p className="min-w-0 font-bold">
                      <span className="tabular-nums">{item.quantity}×</span> {item.product.name}
                      {item.product.variants.length > 1 ? ` ${item.variant.label}` : ""}
                    </p>
                    <p className="shrink-0 tabular-nums">{formatARS(cartUnitPrice(item) * item.quantity)}</p>
                  </li>
                ))}
              </ul>
              {delivery && (
                <p className="text-sm text-ink-soft">
                  El envío (desde {formatARS(checkout.deliveryFromPrice)}) se confirma por WhatsApp antes de que pagues.
                </p>
              )}
              <p className="text-xs text-ink-soft">
                Usamos tu nombre, teléfono y dirección solo para tu pedido y los borramos a los 30 días.
              </p>
              <a href="/privacidad" target="_blank" rel="noreferrer" className="mood-link text-sm">
                Política de privacidad
              </a>
            </>
          )}

          {checkout.errorMsg && (
            <p role="alert" className="mood-error">
              {checkout.errorMsg}
            </p>
          )}
        </div>

        <div className="space-y-2 border-t border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-bold">{delivery ? "Total sin envío" : "Total"}</span>
            <span className="tc-display text-3xl tabular-nums">{formatARS(total)}</span>
          </p>
          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearErrors();
                  setStep(0);
                }}
                aria-label="Paso anterior"
                className="mood-btn-2 !min-h-12"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={checkout.submitting || cart.length === 0 || !settings.is_open}
              className="mood-btn flex-1 uppercase"
            >
              {step === 0 ? (
                <>
                  Continuar
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {checkout.submitting ? "Enviando…" : "Enviar por WhatsApp"}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </Sheet>
  );
}
