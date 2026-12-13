"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, MapPin, Send, Store, Trash2, Truck } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import { cartUnitPrice, type CartItem } from "@/components/store/cart";
import { useCheckout, type CheckoutErrors, type CheckoutField } from "@/components/store/hooks/useCheckout";
import { hasArt, ProductArt } from "@/components/store/ProductVisuals";
import { UndoBanner } from "@/components/UndoBanner";
import { doesProductIncludeFries, mergeRemovedIntoComment } from "@/lib/burger-modules";
import { resolveComboComponents } from "@/lib/combos";
import { formatARS } from "@/lib/format";
import type { Order, Product, StoreSettings } from "@/types/domain";

interface CheckoutDialogProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  allProducts: Product[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onRestoreItem: (item: CartItem, index: number) => void;
  settings: StoreSettings;
  onOrderCreated: (order: Order) => void;
}

type Step = "cart" | "delivery" | "data" | "address" | "payment" | "review";

const TITLES: Record<Step, string> = {
  cart: "Tu pedido",
  delivery: "¿Cómo lo querés?",
  data: "Tus datos",
  address: "¿A dónde va?",
  payment: "¿Cómo pagás?",
  review: "Revisá y enviá",
};

const STEP_FIELDS: Partial<Record<Step, CheckoutField[]>> = {
  data: ["name", "phone"],
  address: ["address"],
  payment: ["cash"],
};

export function CheckoutDialog({
  open,
  onClose,
  cart,
  allProducts,
  onUpdateQty,
  onRemoveItem,
  onRestoreItem,
  settings,
  onOrderCreated,
}: CheckoutDialogProps) {
  const wasOpenRef = useRef(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const nameId = useId();
  const phoneId = useId();
  const addressId = useId();
  const notesId = useId();
  const cashId = useId();

  const [step, setStep] = useState<Step>("cart");
  const {
    setFulfillmentType,
    paymentMethod,
    setPaymentMethod,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    address,
    setAddress,
    addressNotes,
    setAddressNotes,
    cashTendered,
    setCashTendered,
    copiedAlias,
    copyAlias,
    submitting,
    errors,
    setErrors,
    errorMsg,
    clearErrors,
    delivery,
    total,
    deliveryFromPrice,
    hasCashInput,
    parsedCash,
    changeAmount,
    validate,
    send: submitOrder,
  } = useCheckout({ cart, settings, onOrderCreated });
  const [removed, setRemoved] = useState<{ item: CartItem; index: number } | null>(null);

  // Al volver a abrir arranca en el carrito, con lo escrito intacto
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setStep("cart");
      clearErrors();
      setRemoved(null);
    }
    wasOpenRef.current = open;
  }, [open, clearErrors]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const steps: Step[] = delivery
    ? ["delivery", "data", "address", "payment", "review"]
    : ["delivery", "data", "payment", "review"];
  const position = steps.indexOf(step);

  const handleNext = () => {
    if (step === "cart") {
      setRemoved(null);
      setStep("delivery");
      return;
    }
    const found = validate(STEP_FIELDS[step] ?? []);
    setErrors(found);
    const first = Object.keys(found)[0] as CheckoutField | undefined;
    if (first) {
      const ids = { name: nameId, phone: phoneId, address: addressId, cash: cashId };
      document.getElementById(ids[first])?.focus();
      return;
    }
    setStep(steps[position + 1]);
  };

  const handleBack = () => {
    clearErrors();
    setStep(position <= 0 ? "cart" : steps[position - 1]);
  };

  const handleRemove = (item: CartItem, index: number) => {
    setRemoved({ item, index });
    onRemoveItem(item.key);
  };
  const dismissUndo = useCallback(() => setRemoved(null), []);

  const send = () => {
    // El total pudo cambiar después de cargar el efectivo
    const cashProblem = validate(["cash"]);
    if (cashProblem.cash) {
      setErrors(cashProblem);
      setStep("payment");
      return;
    }
    void submitOrder();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "review") send();
    else handleNext();
  };

  const choice = (active: boolean) =>
    `flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 text-left font-bold transition-colors duration-150 motion-reduce:transition-none ${
      active ? "border-orange-deep bg-orange-tint" : "border-line bg-surface hover:bg-sunken"
    }`;

  const fieldError = (key: keyof CheckoutErrors, id: string) =>
    errors[key] ? (
      <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-semibold text-danger">
        {errors[key]}
      </p>
    ) : null;

  const invalid = (key: keyof CheckoutErrors, id: string) => ({
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `${id}-error` : undefined,
  });

  const showFee = delivery && step !== "cart";

  const summaryRow = (label: string, value: string, target: Step) => (
    <div className="flex items-start justify-between gap-3 py-2">
      <div className="min-w-0">
        <dt className="text-sm text-ink-muted">{label}</dt>
        <dd className="break-words font-bold">{value}</dd>
      </div>
      <button
        type="button"
        onClick={() => setStep(target)}
        className="mood-link text-sm"
        aria-label={`Cambiar ${label.toLowerCase()}`}
      >
        Cambiar
      </button>
    </div>
  );

  return (
    <Sheet open={open} onClose={onClose} title={TITLES[step]} closeLabel="Cerrar pedido">
      <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
        {step !== "cart" && (
          <div className="flex items-center gap-3 px-4 pt-3">
            <button type="button" onClick={handleBack} aria-label="Paso anterior" className="mood-icon-btn">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div aria-hidden="true" className="flex flex-1 gap-1.5">
              {steps.map((s, i) => (
                <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= position ? "bg-orange" : "bg-line"}`} />
              ))}
            </div>
            <p className="text-sm font-bold tabular-nums" aria-live="polite">
              <span className="sr-only">Paso </span>
              {position + 1}/{steps.length}
            </p>
          </div>
        )}

        <div ref={bodyRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {!settings.is_open && (
            <p className="mood-error">
              El local está cerrado en este momento: {settings.closed_message || settings.schedule_label}
            </p>
          )}

          {step === "cart" && (
            <>
              <UndoBanner
                message={removed ? `Quitaste ${removed.item.product.name}.` : null}
                onUndo={() => {
                  if (removed) onRestoreItem(removed.item, removed.index);
                  setRemoved(null);
                }}
                onDismiss={dismissUndo}
              />
              {cart.length === 0 ? (
                <p className="py-4 text-center text-ink-soft">
                  Todavía no agregaste nada. Cerrá esta ventana y elegí de la carta.
                </p>
              ) : (
                <ul className="space-y-3">
                  {cart.map((item, index) => {
                    const note = mergeRemovedIntoComment(item.removedIngredients, item.comment);
                    return (
                      <li key={item.key} className="rounded-2xl border border-line bg-surface p-3">
                        <div className="flex gap-3">
                          {hasArt(item.product, allProducts) && (
                            <ProductArt
                              product={item.product}
                              allProducts={allProducts}
                              className="h-20 w-20 shrink-0 self-start rounded-xl border border-line"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="poster text-lg leading-tight">{item.product.name}</p>
                              <p className="shrink-0 font-extrabold tabular-nums">
                                {formatARS(cartUnitPrice(item) * item.quantity)}
                              </p>
                            </div>
                            <div className="text-sm text-ink-soft tabular-nums">
                              {item.product.variants.length > 1 && <p className="font-bold">{item.variant.label}</p>}
                              {doesProductIncludeFries(item.product, settings.categories) && <p>Con papas</p>}
                              {resolveComboComponents(item.product.combo_items, allProducts).map((sub, i) => (
                                <p key={`${sub.productId}-${sub.variantId}-${i}`}>
                                  {sub.quantity * item.quantity}× {sub.name}
                                  {sub.patties > 0 ? ` (${sub.variantLabel})` : ""}
                                </p>
                              ))}
                              {item.addons.map((addon) => (
                                <p key={addon.id}>
                                  + {addon.quantity > 1 ? `${addon.quantity}× ` : ""}
                                  {addon.name} ({formatARS(addon.unitPrice * addon.quantity)}
                                  {item.quantity > 1 ? " c/u" : ""})
                                </p>
                              ))}
                            </div>
                          </div>
                        </div>
                        {note && <p className="mood-note mt-2">{note}</p>}
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <Stepper
                            label={item.product.name}
                            value={item.quantity}
                            min={1}
                            max={30}
                            onChange={(value) => onUpdateQty(item.key, value - item.quantity)}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemove(item, index)}
                            aria-label={`Quitar ${item.product.name} del pedido`}
                            className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-bold text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                            Quitar
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {step === "delivery" && (
            <div role="group" aria-label="Forma de entrega" className="space-y-2">
              <button
                type="button"
                aria-pressed={delivery}
                onClick={() => setFulfillmentType("delivery")}
                className={choice(delivery)}
              >
                <Truck className="h-5 w-5 shrink-0" />
                Envío a domicilio
              </button>
              <button
                type="button"
                aria-pressed={!delivery}
                onClick={() => setFulfillmentType("pickup")}
                className={choice(!delivery)}
              >
                <Store className="h-5 w-5 shrink-0" />
                Retiro en el local
              </button>
              <p className="flex items-start gap-2 pt-1 text-sm text-ink-soft">
                {delivery ? (
                  <>
                    <Truck className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      El envío se suma al total (desde{" "}
                      <strong className="text-ink tabular-nums">{formatARS(deliveryFromPrice)}</strong>). Te
                      confirmamos el monto exacto por WhatsApp antes de que pagues.
                    </span>
                  </>
                ) : (
                  <>
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                    {settings.pickup_address}
                  </>
                )}
              </p>
            </div>
          )}

          {step === "data" && (
            <>
              <div>
                <label htmlFor={nameId} className="mood-label">
                  Tu nombre y apellido
                </label>
                <input
                  id={nameId}
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ej: Lucas Gómez"
                  className="mood-field"
                  {...invalid("name", nameId)}
                />
                {fieldError("name", nameId)}
              </div>
              <div>
                <label htmlFor={phoneId} className="mood-label">
                  WhatsApp de contacto
                </label>
                <input
                  id={phoneId}
                  name="tel"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  enterKeyHint="next"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ej: 342 512 3456"
                  className="mood-field"
                  {...invalid("phone", phoneId)}
                />
                {fieldError("phone", phoneId)}
              </div>
            </>
          )}

          {step === "address" && (
            <>
              <div>
                <label htmlFor={addressId} className="mood-label">
                  Dirección exacta
                </label>
                <input
                  id={addressId}
                  name="street-address"
                  type="text"
                  autoComplete="street-address"
                  enterKeyHint="next"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Calle y altura (ej: Av. 7 de Marzo 1840)"
                  className="mood-field"
                  {...invalid("address", addressId)}
                />
                {fieldError("address", addressId)}
              </div>
              <div>
                <label htmlFor={notesId} className="mood-label">
                  Referencias para el cadete (opcional)
                </label>
                <input
                  id={notesId}
                  type="text"
                  enterKeyHint="next"
                  value={addressNotes}
                  onChange={(e) => setAddressNotes(e.target.value)}
                  placeholder="Casa de rejas negras, timbre 2"
                  className="mood-field"
                />
              </div>
            </>
          )}

          {step === "payment" && (
            <>
              <div role="group" aria-label="Medio de pago" className="space-y-2">
                <button
                  type="button"
                  aria-pressed={paymentMethod === "transfer"}
                  onClick={() => setPaymentMethod("transfer")}
                  className={choice(paymentMethod === "transfer")}
                >
                  Transferencia
                </button>
                <button
                  type="button"
                  aria-pressed={paymentMethod === "cash"}
                  onClick={() => setPaymentMethod("cash")}
                  className={choice(paymentMethod === "cash")}
                >
                  Efectivo
                </button>
              </div>
              {paymentMethod === "transfer" ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink-soft">Alias (mandás el comprobante por WhatsApp)</p>
                    <p className="break-all font-mono text-sm font-bold">{settings.transfer_alias}</p>
                  </div>
                  <button type="button" onClick={copyAlias} className="mood-btn-2 shrink-0">
                    {copiedAlias ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedAlias ? "Copiado" : "Copiar"}
                  </button>
                </div>
              ) : (
                <div>
                  <label htmlFor={cashId} className="mood-label">
                    ¿Con cuánto pagás? (opcional)
                  </label>
                  <input
                    id={cashId}
                    type="text"
                    inputMode="numeric"
                    enterKeyHint="next"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    placeholder={`Ej: ${total}`}
                    className="mood-field tabular-nums"
                    {...invalid("cash", cashId)}
                  />
                  {fieldError("cash", cashId) ?? (
                    <p className="mt-1 text-sm text-ink-soft tabular-nums">
                      {!hasCashInput
                        ? "Si ponés el monto te mostramos el vuelto."
                        : changeAmount > 0
                          ? `Vuelto estimado: ${formatARS(changeAmount)}`
                          : "Pago justo."}
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {step === "review" && (
            <>
              <ul className="divide-y divide-line">
                {cart.map((item) => (
                  <li key={item.key} className="flex justify-between gap-3 py-2">
                    <p className="min-w-0 font-bold">
                      <span className="tabular-nums">{item.quantity}×</span> {item.product.name}
                      {item.product.variants.length > 1 ? ` ${item.variant.label}` : ""}
                    </p>
                    <p className="shrink-0 tabular-nums">{formatARS(cartUnitPrice(item) * item.quantity)}</p>
                  </li>
                ))}
              </ul>
              <dl className="divide-y divide-line border-y border-line">
                {summaryRow("Entrega", delivery ? "Envío a domicilio" : "Retiro en el local", "delivery")}
                {summaryRow("Datos", `${customerName.trim()} · ${customerPhone.trim()}`, "data")}
                {delivery && summaryRow("Dirección", address.trim(), "address")}
                {summaryRow(
                  "Pago",
                  paymentMethod === "transfer"
                    ? "Transferencia"
                    : hasCashInput
                      ? `Efectivo, pagás con ${formatARS(parsedCash)}`
                      : "Efectivo",
                  "payment"
                )}
              </dl>
              <p className="text-xs text-ink-soft">
                Usamos tu nombre, teléfono y dirección solo para tu pedido y los borramos a los 30 días.
              </p>
              <a href="/privacidad" target="_blank" rel="noreferrer" className="mood-link text-sm">
                Política de privacidad
              </a>
            </>
          )}

          {errorMsg && (
            <p role="alert" className="mood-error">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="space-y-2 border-t-2 border-dashed border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <dl className="tabular-nums">
            {showFee && (
              <div className="flex justify-between gap-3 text-sm text-ink-soft">
                <dt>Envío</dt>
                <dd>Desde {formatARS(deliveryFromPrice)} · a confirmar</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-bold">{showFee ? "Total sin envío" : "Total"}</dt>
              <dd className="poster text-2xl">{formatARS(total)}</dd>
            </div>
          </dl>
          <button type="submit" disabled={submitting || cart.length === 0 || !settings.is_open} className="mood-btn w-full">
            {step === "review" ? (
              <>
                <Send className="h-4 w-4" />
                {submitting ? "Enviando…" : "Confirmar y enviar por WhatsApp"}
              </>
            ) : (
              <>
                {step === "cart" ? "Continuar" : "Siguiente"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
