"use client";

import { useEffect, useRef, useState } from "react";
import { Ban, CheckCircle2, ChefHat, Clock, MessageCircle, Store, Truck } from "lucide-react";
import { useStatusChime } from "@/hooks/useStatusChime";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import type { Order, OrderStatus } from "@/types/domain";

export interface TrackingProps {
  initialOrder: Order;
  /** Llave del link de seguimiento (corta, de 12 caracteres). */
  trackingToken: string;
  whatsappNumber: string;
  transferAlias: string;
  pickupAddress: string;
}

function getStatusMeta(order: Order) {
  if (
    order.status === "ready_pickup" ||
    (order.status === "delivering" && order.fulfillment_type === "pickup")
  ) {
    return {
      label: "Listo para retirar en el local",
      hint: "¡Tu pedido ya salió de cocina! Podés pasar a retirarlo por el mostrador.",
      tone: "border-info bg-info-tint text-info",
      icon: Store,
    };
  }

  switch (order.status) {
    case "pending_wsp":
      return order.wsp_confirmed
        ? {
            label: "Pedido confirmado",
            hint: "En breve pasa a la plancha.",
            tone: "border-done bg-done-tint text-done",
            icon: CheckCircle2,
          }
        : {
            label: "Recibimos tu pedido",
            hint: "Confirmalo por WhatsApp: mandanos el mensaje prearmado o respondé el chat si ya te escribimos.",
            tone: "border-warn bg-warn-tint text-warn",
            icon: Clock,
          };
    case "preparing":
      return {
        label: "En preparación en plancha",
        hint: "¡Confirmado! Tu pedido ya está en cocina.",
        tone: "border-orange-deep bg-orange-tint text-orange-deep",
        icon: ChefHat,
      };
    case "delivering":
      return {
        label: "En reparto",
        hint: "Tu pedido salió de cocina y está en camino con el cadete.",
        tone: "border-info bg-info-tint text-info",
        icon: Truck,
      };
    case "served":
    case "completed":
      return {
        label: "Entregado",
        hint: "Tu pedido fue entregado. ¡Buen provecho!",
        tone: "border-done bg-done-tint text-done",
        icon: CheckCircle2,
      };
    case "cancelled":
      return {
        label: "Cancelado",
        hint: "Este pedido fue cancelado desde el mostrador.",
        tone: "border-voided bg-voided-tint text-voided",
        icon: Ban,
      };
  }
}

const STEP_INDEX: Record<OrderStatus, number> = {
  pending_wsp: 0,
  preparing: 1,
  ready_pickup: 2,
  delivering: 2,
  completed: 3,
  cancelled: -1,
  served: 3,
};

/** Seguimiento en vivo: sondeo, vencimiento, aviso sonoro y mensajes de WhatsApp. */
export function useOrderTracking({
  initialOrder,
  trackingToken,
  whatsappNumber,
  transferAlias,
  pickupAddress,
}: TrackingProps) {
  const [order, setOrder] = useState<Order>(initialOrder);
  const [liveWhatsapp, setLiveWhatsapp] = useState(whatsappNumber);
  const [liveAlias, setLiveAlias] = useState(transferAlias);
  const [livePickupAddress, setLivePickupAddress] = useState(pickupAddress);
  const [copied, setCopied] = useState(false);
  const [copiedAlias, setCopiedAlias] = useState(false);
  const [expired, setExpired] = useState(false);
  const chime = useStatusChime();
  const { notify } = chime;

  // Aviso sonoro cuando el local cambia el estado (o confirma el pedido)
  const statusSignature = `${order.status}|${order.wsp_confirmed ? 1 : 0}`;
  const lastSignatureRef = useRef(statusSignature);
  useEffect(() => {
    if (lastSignatureRef.current === statusSignature) return;
    lastSignatureRef.current = statusSignature;
    notify();
  }, [statusSignature, notify]);

  useEffect(() => {
    if (expired) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${order.code}?k=${encodeURIComponent(trackingToken)}`, {
          cache: "no-store",
        });
        if (res.status === 410) {
          setExpired(true);
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as {
          order?: Order;
          settings?: {
            whatsapp_number?: string;
            transfer_alias?: string;
            pickup_address?: string;
          };
        };
        if (data.order) setOrder(data.order);
        if (data.settings?.whatsapp_number) setLiveWhatsapp(data.settings.whatsapp_number);
        if (data.settings?.transfer_alias) setLiveAlias(data.settings.transfer_alias);
        if (data.settings?.pickup_address) setLivePickupAddress(data.settings.pickup_address);
      } catch {
        // Ignora errores transitorios
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [order.code, trackingToken, expired]);

  const copy = async (text: string, mark: (value: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(text);
      mark(true);
      window.setTimeout(() => mark(false), 2000);
    } catch {
      mark(false);
    }
  };

  const delivery = order.fulfillment_type === "delivery";

  return {
    order,
    expired,
    chime,
    meta: getStatusMeta(order),
    currentStepIdx: STEP_INDEX[order.status],
    progressSteps: [
      { key: "pending_wsp", label: order.wsp_confirmed ? "Confirmado" : "Confirmar WSP", icon: MessageCircle },
      { key: "preparing", label: "En plancha", icon: ChefHat },
      { key: "delivering", label: delivery ? "En reparto" : "Listo en local", icon: delivery ? Truck : Store },
      { key: "completed", label: "Entregado", icon: CheckCircle2 },
    ],
    /** Mientras el local no confirma, el cliente solo ve que su pedido llegó. */
    waiting: order.status === "pending_wsp" && !order.wsp_confirmed,
    waUrl: buildWhatsappUrl(liveWhatsapp, order.whatsapp_message),
    chatUrl: buildWhatsappUrl(liveWhatsapp, ""),
    cashChange:
      order.payment_method === "cash" && order.cash_tendered && order.cash_tendered > order.total
        ? order.cash_tendered - order.total
        : 0,
    delivery,
    feePending: delivery && order.delivery_fee <= 0,
    alias: liveAlias,
    pickupAddress: livePickupAddress,
    copied,
    copiedAlias,
    copyMessage: () => copy(order.whatsapp_message, setCopied),
    copyAlias: () => copy(liveAlias, setCopiedAlias),
  };
}
