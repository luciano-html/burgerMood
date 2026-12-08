"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, Copy, MapPin, Send, Store, Trash2, Truck } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import { cartSubtotal, cartUnitPrice, type CartItem } from "@/components/store/cart";
import { doesProductIncludeFries, mergeRemovedIntoComment } from "@/lib/burger-modules";
import { resolveComboComponents } from "@/lib/combos";
import { getDeliveryFromPrice } from "@/lib/delivery";
import { formatARS } from "@/lib/format";
import type { FulfillmentType, Order, PaymentMethod, StoreSettings } from "@/types/domain";

interface CheckoutDialogProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  settings: StoreSettings;
  onOrderCreated: (order: Order) => void;
}

const SAVED_CUSTOMER_KEY = "cb_saved_customer_v1";

export function CheckoutDialog({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  settings,
  onOrderCreated,
}: CheckoutDialogProps) {
  const wasOpenRef = useRef(false);
  const nameId = useId();
  const phoneId = useId();
  const addressId = useId();
  const notesId = useId();
  const cashId = useId();

  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("delivery");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("transfer");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [addressNotes, setAddressNotes] = useState("");
  const [cashTendered, setCashTendered] = useState("");
  const [copiedAlias, setCopiedAlias] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_CUSTOMER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          customerName?: string;
          customerPhone?: string;
          address?: string;
        };
        if (parsed.customerName) setCustomerName(parsed.customerName);
        if (parsed.customerPhone) setCustomerPhone(parsed.customerPhone);
        if (parsed.address) setAddress(parsed.address);
      }
    } catch {
      // Ignora error de storage
    }
  }, []);

  // El error anterior se limpia solo al volver a abrir, no con cada sondeo
  useEffect(() => {
    if (open && !wasOpenRef.current) setErrorMsg(null);
    wasOpenRef.current = open;
  }, [open]);

  const deliveryFromPrice = useMemo(() => getDeliveryFromPrice(settings), [settings]);

  const subtotal = cartSubtotal(cart);
  // El costo del envío no se suma acá: el local lo confirma por WhatsApp.
  const total = subtotal;

  const hasCashInput = cashTendered.trim() !== "";
  const parsedCash = Number(cashTendered.replace(/\D/g, "")) || 0;
  const changeAmount = hasCashInput && parsedCash > total ? parsedCash - total : 0;
  const isCashValid = paymentMethod !== "cash" || !hasCashInput || parsedCash >= total;

  const handleCopyAlias = async () => {
    try {
      await navigator.clipboard.writeText(settings.transfer_alias);
      setCopiedAlias(true);
      window.setTimeout(() => setCopiedAlias(false), 2000);
    } catch {
      setCopiedAlias(false);
    }
  };

  const handleFieldKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    const form = e.currentTarget.form;
    if (!form) return;
    const fields = Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        "input:not([type='hidden']):not(:disabled), textarea:not(:disabled)"
      )
    );
    const currentIndex = fields.indexOf(e.currentTarget);
    const nextField = currentIndex >= 0 ? fields[currentIndex + 1] : null;
    if (nextField) {
      nextField.focus();
    } else {
      e.currentTarget.blur();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings.is_open) {
      setErrorMsg("El local está cerrado en este momento.");
      return;
    }
    if (cart.length === 0) {
      setErrorMsg("Agregá al menos un producto al pedido.");
      return;
    }
    if (paymentMethod === "cash" && hasCashInput && parsedCash < total) {
      setErrorMsg(
        `Si indicás un monto en efectivo, debe ser mayor o igual al total (${formatARS(total)}), o dejalo vacío.`
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      window.localStorage.setItem(
        SAVED_CUSTOMER_KEY,
        JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          address: address.trim(),
        })
      );
    } catch {
      // Continúa si falla storage
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          fulfillment_type: fulfillmentType,
          address: fulfillmentType === "delivery" ? address.trim() : null,
          address_notes: fulfillmentType === "delivery" ? addressNotes.trim() : null,
          payment_method: paymentMethod,
          cash_tendered:
            paymentMethod === "cash" && hasCashInput && parsedCash > 0 ? parsedCash : null,
          items: cart.map((item) => ({
            productId: item.product.id,
            variantId: item.variant.id,
            quantity: item.quantity,
            comment: item.comment,
            removed_ingredients: item.removedIngredients,
            // Solo id y cantidad: el precio lo pone el servidor
            addons: item.addons.map((a) => ({ id: a.id, quantity: a.quantity })),
          })),
        }),
      });

      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || "No se pudo registrar el pedido.");
      }

      onOrderCreated(data.order);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Ocurrió un error al enviar el pedido.");
    } finally {
      setSubmitting(false);
    }
  };

  const choice = (active: boolean) =>
    `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 px-3 text-sm font-bold transition-colors duration-200 motion-reduce:transition-none ${
      active ? "border-orange-deep bg-orange-tint" : "border-line bg-surface hover:bg-sunken"
    }`;

  return (
    <Sheet open={open} onClose={onClose} title="Tu pedido" closeLabel="Cerrar pedido">
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
          {!settings.is_open && (
            <p className="mood-error">
              El local está cerrado en este momento: {settings.closed_message || settings.schedule_label}
            </p>
          )}

          {cart.length === 0 ? (
            <p className="py-4 text-center text-ink-soft">
              Todavía no agregaste nada. Cerrá esta ventana y elegí de la carta.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {cart.map((item) => {
                const note = mergeRemovedIntoComment(item.removedIngredients, item.comment);
                return (
                  <li key={item.key} className="py-3 first:pt-0">
                    <div className="flex items-start justify-between gap-3">
                      <p className="mood-name text-[1.125rem]">
                        {item.product.name}
                        {item.product.variants.length > 1 && (
                          <span className="ml-2 font-body text-sm font-bold normal-case">{item.variant.label}</span>
                        )}
                      </p>
                      <p className="shrink-0 font-extrabold tabular-nums">
                        {formatARS(cartUnitPrice(item) * item.quantity)}
                      </p>
                    </div>
                    <div className="space-y-0.5 text-sm text-ink-soft tabular-nums">
                      {doesProductIncludeFries(item.product, settings.categories) && <p>Incluye porción de papas</p>}
                      {resolveComboComponents(item.product.combo_items).map((sub, index) => (
                        <p key={`${sub.productId}-${sub.variantId}-${index}`}>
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
                    {note && <p className="mood-note mt-1.5">{note}</p>}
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
                        onClick={() => onRemoveItem(item.key)}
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

          <fieldset>
            <legend className="mb-2 text-lg font-bold">¿Cómo lo recibís?</legend>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={fulfillmentType === "delivery"}
                onClick={() => setFulfillmentType("delivery")}
                className={choice(fulfillmentType === "delivery")}
              >
                <Truck className="h-4 w-4 shrink-0" />
                Envío a domicilio
              </button>
              <button
                type="button"
                aria-pressed={fulfillmentType === "pickup"}
                onClick={() => setFulfillmentType("pickup")}
                className={choice(fulfillmentType === "pickup")}
              >
                <Store className="h-4 w-4 shrink-0" />
                Retiro en el local
              </button>
            </div>
            <p className="mt-2 flex items-start gap-2 text-sm text-ink-soft">
              {fulfillmentType === "delivery" ? (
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
          </fieldset>

          <div className="space-y-3">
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
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                onKeyDown={handleFieldKeyDown}
                placeholder="Ej: Lucas Gómez"
                className="mood-field"
              />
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
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                onKeyDown={handleFieldKeyDown}
                placeholder="Ej: 342 512 3456"
                className="mood-field"
              />
            </div>
            {fulfillmentType === "delivery" && (
              <>
                <div>
                  <label htmlFor={addressId} className="mood-label">
                    Dirección exacta
                  </label>
                  <textarea
                    id={addressId}
                    name="street-address"
                    autoComplete="street-address"
                    enterKeyHint="next"
                    rows={2}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    onKeyDown={handleFieldKeyDown}
                    placeholder="Calle y altura (ej: Av. 7 de Marzo 1840)"
                    className="mood-field resize-none"
                  />
                </div>
                <div>
                  <label htmlFor={notesId} className="mood-label">
                    Referencias para el cadete (opcional)
                  </label>
                  <input
                    id={notesId}
                    type="text"
                    enterKeyHint={paymentMethod === "cash" ? "next" : "done"}
                    value={addressNotes}
                    onChange={(e) => setAddressNotes(e.target.value)}
                    onKeyDown={handleFieldKeyDown}
                    placeholder="Casa de rejas negras, timbre 2"
                    className="mood-field"
                  />
                </div>
              </>
            )}
          </div>

          <fieldset>
            <legend className="mb-2 text-lg font-bold">Medio de pago</legend>
            <div className="grid grid-cols-2 gap-2">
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
              <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink-soft">Alias (mandás el comprobante por WhatsApp)</p>
                  <p className="break-all font-mono text-sm font-bold">{settings.transfer_alias}</p>
                </div>
                <button type="button" onClick={handleCopyAlias} className="mood-btn-2 shrink-0">
                  {copiedAlias ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedAlias ? "Copiado" : "Copiar"}
                </button>
              </div>
            ) : (
              <div className="mt-2">
                <label htmlFor={cashId} className="mood-label">
                  ¿Con cuánto pagás? (opcional)
                </label>
                <input
                  id={cashId}
                  type="text"
                  inputMode="numeric"
                  enterKeyHint="done"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  onKeyDown={handleFieldKeyDown}
                  placeholder={`Ej: ${total}`}
                  aria-invalid={!isCashValid}
                  className="mood-field tabular-nums"
                />
                <p
                  className={`mt-1 text-sm tabular-nums ${isCashValid ? "text-ink-soft" : "font-bold text-danger"}`}
                >
                  {!hasCashInput
                    ? "Si ponés el monto te mostramos el vuelto."
                    : !isCashValid
                      ? `El monto tiene que cubrir el total (${formatARS(total)}), o dejalo vacío.`
                      : changeAmount > 0
                        ? `Vuelto estimado: ${formatARS(changeAmount)}`
                        : `Pago justo (${formatARS(total)}).`}
                </p>
              </div>
            )}
          </fieldset>

          {errorMsg && (
            <p role="alert" className="mood-error">
              {errorMsg}
            </p>
          )}

          <p className="text-xs text-ink-soft">
            Usamos tu nombre, teléfono y dirección solo para tu pedido y los borramos a los 30 días.{" "}
            <a href="/privacidad" target="_blank" rel="noreferrer" className="font-bold text-orange-deep underline">
              Política de privacidad
            </a>
          </p>
        </div>

        <div className="space-y-2 border-t border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <dl className="text-sm tabular-nums">
            {fulfillmentType === "delivery" && (
              <div className="flex justify-between gap-3 text-ink-soft">
                <dt>Envío</dt>
                <dd>Desde {formatARS(deliveryFromPrice)} · a confirmar</dd>
              </div>
            )}
            <div className="flex justify-between gap-3 text-lg font-extrabold">
              <dt>{fulfillmentType === "delivery" ? "Total sin envío" : "Total"}</dt>
              <dd>{formatARS(total)}</dd>
            </div>
          </dl>
          <button
            type="submit"
            disabled={submitting || cart.length === 0 || !settings.is_open || !isCashValid}
            className="mood-btn w-full"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Enviando…" : "Confirmar y enviar por WhatsApp"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
