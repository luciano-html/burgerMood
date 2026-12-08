"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Store, Trash2, Truck } from "lucide-react";
import { UndoBanner } from "@/components/UndoBanner";
import { AddonPicker } from "@/components/shared/AddonPicker";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import { ProductPad } from "@/components/admin/order-cart";
import { PAYMENT_LABELS, PAYMENT_METHODS } from "@/components/admin/status";
import {
  addonsUnitTotal,
  getAvailableAddonsForProduct,
  resolveOrderItemAddons,
  stripAddonsFromComment,
  type AddonRequest,
} from "@/lib/addons";
import { DEFAULT_DELIVERY_ZONES } from "@/lib/burger-modules";
import { formatComboSummary } from "@/lib/combos";
import { formatARS } from "@/lib/format";
import type {
  CategoryConfig,
  FulfillmentType,
  Order,
  OrderItem,
  PaymentMethod,
  Product,
  ProductVariant,
  StoreSettings,
} from "@/types/domain";

interface EditableLine extends OrderItem {
  lineKey: string;
}

interface EditOrderDialogProps {
  order: Order | null;
  products: Product[];
  categories: CategoryConfig[];
  settings: StoreSettings;
  onClose: () => void;
  onSaved: () => void;
  onUnauthorized?: () => void;
}

export function EditOrderDialog({
  order,
  products,
  categories,
  settings,
  onClose,
  onSaved,
  onUnauthorized,
}: EditOrderDialogProps) {
  const initializedOrderIdRef = useRef<string | null>(null);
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

  const [lines, setLines] = useState<EditableLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("delivery");
  const [selectedZoneId, setSelectedZoneId] = useState<string>("");
  const [address, setAddress] = useState("");
  const [addressNotes, setAddressNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [cashTendered, setCashTendered] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [removedLineSnapshot, setRemovedLineSnapshot] = useState<{
    line: EditableLine;
    index: number;
  } | null>(null);

  // Carga el formulario una sola vez por pedido: el polling no pisa lo que se está editando
  useEffect(() => {
    if (!order) {
      initializedOrderIdRef.current = null;
      return;
    }

    if (initializedOrderIdRef.current !== order.id) {
      initializedOrderIdRef.current = order.id;
      setCustomerName(order.customer_name);
      setCustomerPhone(order.customer_phone);
      setFulfillmentType(order.fulfillment_type);
      const matchedZone =
        (order.delivery_zone_id && zones.find((z) => z.id === order.delivery_zone_id)) ||
        (order.delivery_zone_name &&
          zones.find(
            (z) => z.name.toLowerCase() === order.delivery_zone_name?.toLowerCase()
          )) ||
        (order.delivery_fee > 0 && zones.find((z) => z.price === order.delivery_fee)) ||
        null;
      // Sin zona fijada (pedido web "a confirmar") no se preselecciona ninguna: el envío queda como está.
      setSelectedZoneId(matchedZone ? matchedZone.id : "");
      setAddress(order.address ?? "");
      setAddressNotes(order.address_notes ?? "");
      setPaymentMethod(order.payment_method);
      setCashTendered(order.cash_tendered ? String(order.cash_tendered) : "");
      setLines(
        order.items.map((it, idx) => ({
          ...it,
          // Los agregados se muestran aparte: el servidor los vuelve a anteponer al guardar
          comment: stripAddonsFromComment(it.comment, it.addons),
          lineKey: `${it.productId}__${it.variantId}__${idx}`,
        }))
      );
      setErrorMsg(null);
      setRemovedLineSnapshot(null);
    }
  }, [order, zones]);

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === selectedZoneId) ?? null,
    [zones, selectedZoneId]
  );

  /** Cambia los agregados de una línea. Los que ya estaban conservan su precio (igual que el servidor). */
  const updateLineAddons = (lineKey: string, requested: AddonRequest[]) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.lineKey !== lineKey) return line;
        const product = products.find((p) => p.id === line.productId);
        if (!product) return line;
        const base = line.basePrice ?? line.unitPrice - addonsUnitTotal(line.addons);
        const original = order?.items.find(
          (it) => it.productId === line.productId && it.variantId === line.variantId
        )?.addons;
        try {
          const addons = resolveOrderItemAddons(
            product,
            requested,
            settings.addons ?? [],
            categories,
            original
          );
          return { ...line, basePrice: base, addons, unitPrice: base + addonsUnitTotal(addons) };
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : "Ese agregado no está disponible.");
          return line;
        }
      })
    );
  };

  const handleAddProduct = (product: Product, variant: ProductVariant) => {
    setErrorMsg(null);
    setLines((prev) => {
      const existing = prev.find(
        (l) => l.productId === product.id && l.variantId === variant.id && !l.comment.trim() && !l.addons?.length
      );
      if (existing) {
        return prev.map((l) =>
          l.lineKey === existing.lineKey
            ? { ...l, quantity: Math.min(30, l.quantity + 1) }
            : l
        );
      }
      return [
        ...prev,
        {
          lineKey: `${product.id}__${variant.id}__${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          productId: product.id,
          name: product.name,
          category: product.category,
          bread: product.bread,
          variantId: variant.id,
          variantLabel: variant.label,
          patties: variant.patties,
          unitPrice: variant.price,
          quantity: 1,
          comment: "",
          removed_ingredients: null,
          combo_items: product.combo_items ?? null,
        },
      ];
    });
  };

  const removeLineWithUndo = (line: EditableLine, index: number) => {
    setRemovedLineSnapshot({ line, index });
    setLines((prev) => prev.filter((l) => l.lineKey !== line.lineKey));
  };

  const restoreRemovedLine = () => {
    if (!removedLineSnapshot) return;
    const { line, index } = removedLineSnapshot;
    setLines((prev) => {
      const next = [...prev];
      const safeIndex = Math.max(0, Math.min(next.length, index));
      next.splice(safeIndex, 0, line);
      return next;
    });
    setRemovedLineSnapshot(null);
  };

  const updateLineComment = (lineKey: string, comment: string) => {
    setLines((prev) => prev.map((l) => (l.lineKey === lineKey ? { ...l, comment } : l)));
  };

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const deliveryFee =
    fulfillmentType === "delivery"
      ? selectedZone?.price ?? (order?.fulfillment_type === "delivery" ? order.delivery_fee : 0)
      : 0;
  const total = subtotal + deliveryFee;
  const parsedCash = Number(cashTendered.replace(/\D/g, "")) || 0;
  const changeAmount = parsedCash > total ? parsedCash - total : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    if (lines.length === 0) {
      setErrorMsg("La comanda debe tener al menos un ítem.");
      return;
    }
    if (!customerName.trim()) {
      setErrorMsg("El nombre del cliente es obligatorio.");
      return;
    }
    if (fulfillmentType === "delivery" && !address.trim()) {
      setErrorMsg("Ingresá la dirección de entrega para Delivery.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    try {
      const cleanItems: OrderItem[] = lines.map(({ lineKey: _omit, ...rest }) => {
        void _omit;
        return rest;
      });

      const res = await fetch(`/api/orders/${order.code}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          fulfillment_type: fulfillmentType,
          delivery_zone_id: fulfillmentType === "delivery" ? selectedZone?.id ?? null : null,
          address: fulfillmentType === "delivery" ? address.trim() : null,
          address_notes: fulfillmentType === "delivery" ? addressNotes.trim() : null,
          payment_method: paymentMethod,
          cash_tendered: paymentMethod === "cash" && parsedCash > 0 ? parsedCash : null,
          items: cleanItems,
        }),
      });

      if (res.status === 401) {
        onUnauthorized?.();
        return;
      }

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar la comanda.");
      }

      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error guardando los cambios.");
    } finally {
      setSaving(false);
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
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="mood-field"
        {...props}
      />
    </div>
  );
  // Tarjeta / QR solo en pedidos cargados en el mostrador
  const methods = PAYMENT_METHODS.filter((m) => m !== "card" || order?.source === "pos");

  return (
    <Sheet
      open={Boolean(order)}
      onClose={onClose}
      title={`Editar #${order?.code ?? ""}`}
      closeLabel="Cerrar edición de comanda"
      wide
    >
      {order && (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[1.2fr,1fr]">
            <ProductPad products={products} categories={categories} onAdd={handleAddProduct} />

            <div className="space-y-4">
              <div className="space-y-2">
                <p className="mood-label tabular-nums">
                  En la comanda ({lines.reduce((s, l) => s + l.quantity, 0)})
                </p>
                <UndoBanner
                  message={
                    removedLineSnapshot ? `Quitaste ${removedLineSnapshot.line.name} de la comanda.` : null
                  }
                  onUndo={restoreRemovedLine}
                  onDismiss={() => setRemovedLineSnapshot(null)}
                />
                <ul className="space-y-2">
                  {lines.map((line, idx) => {
                    const product = products.find((p) => p.id === line.productId);
                    const offered = product
                      ? getAvailableAddonsForProduct(product, settings.addons ?? [], categories)
                      : [];
                    return (
                      <li key={line.lineKey} className="space-y-2 rounded-xl border border-line bg-surface p-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold">
                              {line.name}
                              {line.patties > 0 && (
                                <span className="font-semibold text-orange-deep"> · {line.variantLabel}</span>
                              )}
                            </p>
                            {line.combo_items?.length ? (
                              <p className="text-xs text-ink-muted tabular-nums">
                                {formatComboSummary(line.combo_items, line.quantity, products)}
                              </p>
                            ) : null}
                            <p className="text-sm font-bold tabular-nums">
                              {formatARS(line.unitPrice * line.quantity)}
                            </p>
                          </div>
                          <Stepper
                            label={line.name}
                            value={line.quantity}
                            min={1}
                            max={30}
                            onChange={(quantity) =>
                              setLines((prev) =>
                                prev.map((l) => (l.lineKey === line.lineKey ? { ...l, quantity } : l))
                              )
                            }
                          />
                          <button
                            type="button"
                            onClick={() => removeLineWithUndo(line, idx)}
                            aria-label={`Quitar ${line.name}`}
                            className="mood-icon-btn hover:border-danger hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        {offered.length > 0 && (
                          <details>
                            <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-bold text-orange-deep">
                              Agregados
                              {line.addons?.length ? `: ${line.addons.map((a) => a.name).join(", ")}` : ""}
                            </summary>
                            <AddonPicker
                              legend="Agregados"
                              addons={offered}
                              value={(line.addons ?? []).map((a) => ({ id: a.id, quantity: a.quantity }))}
                              onChange={(value) => updateLineAddons(line.lineKey, value)}
                            />
                          </details>
                        )}
                        <input
                          type="text"
                          maxLength={220}
                          value={line.comment}
                          onChange={(e) => updateLineComment(line.lineKey, e.target.value)}
                          aria-label={`Comentario de cocina para ${line.name}`}
                          placeholder="Comentario de cocina (opcional)"
                          className="mood-field"
                        />
                      </li>
                    );
                  })}
                </ul>
              </div>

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
                  <>
                    <p className="text-sm text-ink-soft tabular-nums">
                      {deliveryFee > 0 ? `Envío: ${formatARS(deliveryFee)}` : "Envío a confirmar"}
                    </p>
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
                  </>
                )}
              </fieldset>

              <div className="grid gap-2 sm:grid-cols-2">
                {field(nameId, "Nombre del cliente *", customerName, setCustomerName, { required: true })}
                {field(phoneId, "WhatsApp", customerPhone, setCustomerPhone, { type: "tel" })}
                {fulfillmentType === "delivery" &&
                  field(addrId, "Dirección de envío *", address, setAddress, { required: true })}
                {fulfillmentType === "delivery" &&
                  field(notesId, "Referencia (opcional)", addressNotes, setAddressNotes)}
              </div>

              <fieldset className="space-y-2">
                <legend className="mood-label">Pago</legend>
                <div className="flex flex-wrap gap-2">
                  {methods.map((method) => (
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
                  field(cashId, "Abona con (opcional)", cashTendered, setCashTendered, { inputMode: "numeric" })}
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
              <button type="button" onClick={onClose} className="mood-btn-2 min-h-12">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || lines.length === 0 || !customerName.trim()}
                className="mood-btn flex-1 tabular-nums"
              >
                {saving ? "Guardando…" : `Guardar · ${formatARS(total)}`}
              </button>
            </div>
          </div>
        </form>
      )}
    </Sheet>
  );
}
