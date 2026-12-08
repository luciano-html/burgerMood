"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Store, Truck } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { cartTotal, CartLines, ProductPad, toRequestItems, usePanelCart } from "@/components/admin/order-cart";
import { PAYMENT_LABELS, PAYMENT_METHODS } from "@/components/admin/status";
import { DEFAULT_DELIVERY_ZONES } from "@/lib/burger-modules";
import { formatARS } from "@/lib/format";
import type {
  CategoryConfig,
  FulfillmentType,
  PaymentMethod,
  Product,
  StoreSettings,
} from "@/types/domain";

interface PosOrderDialogProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  categories: CategoryConfig[];
  settings: StoreSettings;
  onOrderCreated: () => void;
  onUnauthorized?: () => void;
}

export function PosOrderDialog({
  open,
  onClose,
  products,
  categories,
  settings,
  onOrderCreated,
  onUnauthorized,
}: PosOrderDialogProps) {
  const wasOpenRef = useRef(false);
  const nameId = useId();
  const phoneId = useId();
  const addrId = useId();
  const notesId = useId();
  const cashId = useId();

  const zones = useMemo(
    () =>
      settings.delivery_zones?.length ? settings.delivery_zones : DEFAULT_DELIVERY_ZONES,
    [settings.delivery_zones]
  );

  const cart = usePanelCart();
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("pickup");
  const [selectedZoneId, setSelectedZoneId] = useState<string>(zones[0]?.id ?? "centro");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [addressNotes, setAddressNotes] = useState("");
  const [cashTendered, setCashTendered] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!zones.some((z) => z.id === selectedZoneId) && zones[0]) {
      setSelectedZoneId(zones[0].id);
    }
  }, [zones, selectedZoneId]);

  // Cada apertura arranca limpia (el polling no reinicia nada mientras está abierto)
  useEffect(() => {
    if (open && !wasOpenRef.current) resetPos();
    wasOpenRef.current = open;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? zones[0] ?? null,
    [zones, selectedZoneId]
  );

  const addons = settings.addons ?? [];
  const subtotal = cartTotal(cart.lines, addons);
  const deliveryFee =
    fulfillmentType === "delivery" ? selectedZone?.price ?? settings.delivery_fee : 0;
  const total = subtotal + deliveryFee;
  const parsedCash = Number(cashTendered.replace(/\D/g, "")) || 0;
  const changeAmount = parsedCash > total ? parsedCash - total : 0;

  const handleFieldKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    const form = e.currentTarget.form;
    if (!form) return;
    const fields = Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        "input:not([type='hidden']):not([type='search']):not(:disabled), textarea:not(:disabled)"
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

  const resetPos = () => {
    cart.reset();
    setFulfillmentType("pickup");
    setSelectedZoneId(zones[0]?.id ?? "centro");
    setPaymentMethod("cash");
    setCustomerName("");
    setCustomerPhone("");
    setAddress("");
    setAddressNotes("");
    setCashTendered("");
    setErrorMsg(null);
  };

  const handleClose = () => {
    resetPos();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.lines.length === 0) {
      setErrorMsg("Agregá al menos un producto al pedido.");
      return;
    }
    if (!customerName.trim()) {
      setErrorMsg("El nombre del cliente es obligatorio en las ventas del local.");
      return;
    }
    if (fulfillmentType === "delivery" && !address.trim()) {
      setErrorMsg("Ingresá la dirección para Delivery.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source: "pos",
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          fulfillment_type: fulfillmentType,
          delivery_zone_id: fulfillmentType === "delivery" ? selectedZone?.id ?? null : null,
          address: fulfillmentType === "delivery" ? address.trim() : null,
          address_notes: fulfillmentType === "delivery" ? addressNotes.trim() : null,
          payment_method: paymentMethod,
          cash_tendered: paymentMethod === "cash" && parsedCash > 0 ? parsedCash : null,
          items: toRequestItems(cart.lines),
        }),
      });

      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo cargar el pedido.");
      }

      resetPos();
      onOrderCreated();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error cargando el pedido.");
    } finally {
      setSubmitting(false);
    }
  };

  const option = (selected: boolean) =>
    `inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors ${
      selected ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink hover:bg-sunken"
    }`;
  const field = (
    id: string,
    label: string,
    value: string,
    setValue: (v: string) => void,
    props: React.InputHTMLAttributes<HTMLInputElement> = {}
  ) => (
    <div>
      <label htmlFor={id} className="mood-label">
        {label}
      </label>
      <input
        id={id}
        type="text"
        enterKeyHint="next"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleFieldKeyDown}
        className="mood-field"
        {...props}
      />
    </div>
  );

  return (
    <Sheet open={open} onClose={handleClose} title="Pedido mostrador" closeLabel="Cerrar carga rápida" wide>
      {open && (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1.2fr,1fr]">
            <ProductPad products={products} categories={categories} onAdd={cart.add} />

            <div className="space-y-4">
              <CartLines
                cart={cart}
                products={products}
                categories={categories}
                addons={addons}
                emptyText="Tocá un producto para sumarlo al pedido."
              />

              <fieldset className="space-y-2">
                <legend className="mood-label">Entrega</legend>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" aria-pressed={fulfillmentType === "pickup"} onClick={() => setFulfillmentType("pickup")} className={option(fulfillmentType === "pickup")}>
                    <Store className="h-4 w-4" />
                    Mostrador
                  </button>
                  <button type="button" aria-pressed={fulfillmentType === "delivery"} onClick={() => setFulfillmentType("delivery")} className={option(fulfillmentType === "delivery")}>
                    <Truck className="h-4 w-4" />
                    Delivery
                  </button>
                </div>
                {fulfillmentType === "delivery" && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {zones.map((zone) => (
                      <button
                        key={zone.id}
                        type="button"
                        aria-pressed={selectedZone?.id === zone.id}
                        onClick={() => setSelectedZoneId(zone.id)}
                        className={`${option(selectedZone?.id === zone.id)} justify-between rounded-xl text-left`}
                      >
                        <span>{zone.name}</span>
                        <span className="shrink-0 tabular-nums">{formatARS(zone.price)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </fieldset>

              <div className="grid gap-2 sm:grid-cols-2">
                {field(nameId, "Nombre del cliente *", customerName, setCustomerName, { required: true })}
                {field(phoneId, "WhatsApp (opcional)", customerPhone, setCustomerPhone, { type: "tel", inputMode: "tel" })}
                {fulfillmentType === "delivery" &&
                  field(addrId, "Dirección de entrega *", address, setAddress, { required: true })}
                {fulfillmentType === "delivery" &&
                  field(notesId, "Referencia (opcional)", addressNotes, setAddressNotes)}
              </div>

              <fieldset className="space-y-2">
                <legend className="mood-label">Pago</legend>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      aria-pressed={paymentMethod === method}
                      onClick={() => setPaymentMethod(method)}
                      className={option(paymentMethod === method)}
                    >
                      {PAYMENT_LABELS[method]}
                    </button>
                  ))}
                </div>
                {paymentMethod === "cash" &&
                  field(cashId, "Abona con (opcional, calcula el vuelto)", cashTendered, setCashTendered, {
                    inputMode: "numeric",
                    enterKeyHint: "done",
                  })}
                {paymentMethod === "cash" && changeAmount > 0 && (
                  <p className="text-sm font-extrabold tabular-nums">Vuelto: {formatARS(changeAmount)}</p>
                )}
              </fieldset>
            </div>
          </div>

          <div className="space-y-2 border-t border-line p-3">
            {errorMsg && (
              <p role="alert" className="mood-error">
                {errorMsg}
              </p>
            )}
            <div className="flex gap-2">
              <button type="button" onClick={handleClose} className="mood-btn-2 min-h-12">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting || cart.lines.length === 0 || !customerName.trim()}
                className="mood-btn flex-1 tabular-nums"
              >
                {submitting ? "Cargando…" : `Cargar pedido · ${formatARS(total)}`}
              </button>
            </div>
          </div>
        </form>
      )}
    </Sheet>
  );
}
