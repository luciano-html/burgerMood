"use client";

import { useCallback, useEffect, useState } from "react";
import { cartSubtotal, type CartItem } from "@/components/store/cart";
import { getDeliveryFromPrice } from "@/lib/delivery";
import { formatARS } from "@/lib/format";
import type { FulfillmentType, Order, PaymentMethod, StoreSettings } from "@/types/domain";

const SAVED_CUSTOMER_KEY = "cb_saved_customer_v1";

export type CheckoutField = "name" | "phone" | "address" | "cash";
export type CheckoutErrors = Partial<Record<CheckoutField, string>>;

interface CheckoutOptions {
  cart: CartItem[];
  settings: StoreSettings;
  onOrderCreated: (order: Order) => void;
}

/** Datos del cliente, validaciones y envío del pedido. Cada versión decide en qué pasos los pide. */
export function useCheckout({ cart, settings, onOrderCreated }: CheckoutOptions) {
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("delivery");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("transfer");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [addressNotes, setAddressNotes] = useState("");
  const [cashTendered, setCashTendered] = useState("");
  const [copiedAlias, setCopiedAlias] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  /** Nombre de un pedido anterior desde este celular. */
  const [returningName, setReturningName] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_CUSTOMER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          customerName?: string;
          customerPhone?: string;
          address?: string;
        };
        if (parsed.customerName) {
          setCustomerName(parsed.customerName);
          setReturningName(parsed.customerName);
        }
        if (parsed.customerPhone) setCustomerPhone(parsed.customerPhone);
        if (parsed.address) setAddress(parsed.address);
      }
    } catch {
      // Ignora error de storage
    }
  }, []);

  const delivery = fulfillmentType === "delivery";
  // El costo del envío no se suma acá: el local lo confirma por WhatsApp.
  const total = cartSubtotal(cart);
  const deliveryFromPrice = getDeliveryFromPrice(settings);

  const hasCashInput = cashTendered.trim() !== "";
  const parsedCash = Number(cashTendered.replace(/\D/g, "")) || 0;
  const changeAmount = hasCashInput && parsedCash > total ? parsedCash - total : 0;

  const validate = (fields: CheckoutField[]): CheckoutErrors => {
    const found: CheckoutErrors = {};
    if (fields.includes("name") && !customerName.trim())
      found.name = "Decinos tu nombre para identificar el pedido.";
    if (fields.includes("phone") && customerPhone.replace(/\D/g, "").length < 7)
      found.phone = "Poné un número completo: te escribimos por ahí.";
    if (fields.includes("address") && delivery && !address.trim()) found.address = "Falta la calle y la altura.";
    if (fields.includes("cash") && paymentMethod === "cash" && hasCashInput && parsedCash < total)
      found.cash = `El monto tiene que cubrir ${formatARS(total)}, o dejalo vacío.`;
    return found;
  };

  const clearErrors = useCallback(() => {
    setErrors({});
    setErrorMsg(null);
  }, []);

  const saveCustomer = () => {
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
  };

  const copyAlias = async () => {
    try {
      await navigator.clipboard.writeText(settings.transfer_alias);
      setCopiedAlias(true);
      window.setTimeout(() => setCopiedAlias(false), 2000);
    } catch {
      setCopiedAlias(false);
    }
  };

  const send = async () => {
    if (!settings.is_open) return setErrorMsg("El local está cerrado en este momento.");
    if (cart.length === 0) return setErrorMsg("Agregá al menos un producto al pedido.");

    setSubmitting(true);
    setErrorMsg(null);
    saveCustomer();

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          fulfillment_type: fulfillmentType,
          address: delivery ? address.trim() : null,
          address_notes: delivery ? addressNotes.trim() : null,
          payment_method: paymentMethod,
          cash_tendered: paymentMethod === "cash" && hasCashInput && parsedCash > 0 ? parsedCash : null,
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

  return {
    fulfillmentType,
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
    setErrorMsg,
    clearErrors,
    returningName,
    delivery,
    total,
    deliveryFromPrice,
    hasCashInput,
    parsedCash,
    changeAmount,
    validate,
    saveCustomer,
    send,
  };
}

export type Checkout = ReturnType<typeof useCheckout>;
