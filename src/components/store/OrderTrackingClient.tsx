"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BellOff,
  Ban,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  MapPin,
  MessageCircle,
  Store,
  Truck,
} from "lucide-react";
import { Wordmark } from "@/components/BurgerMoodEmblem";
import { useStatusChime } from "@/hooks/useStatusChime";
import { stripAddonsFromComment } from "@/lib/addons";
import { formatARS, formatTimeAR } from "@/lib/format";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import type { Order, OrderStatus } from "@/types/domain";

interface OrderTrackingClientProps {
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

export function OrderTrackingClient({
  initialOrder,
  trackingToken,
  whatsappNumber,
  transferAlias,
  pickupAddress,
}: OrderTrackingClientProps) {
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

  const meta = getStatusMeta(order);
  const StatusIcon = meta.icon;
  const currentStepIdx = STEP_INDEX[order.status];
  const waUrl = buildWhatsappUrl(liveWhatsapp, order.whatsapp_message);
  const cashChange =
    order.payment_method === "cash" && order.cash_tendered && order.cash_tendered > order.total
      ? order.cash_tendered - order.total
      : 0;

  const progressSteps = [
    {
      key: "pending_wsp",
      label: order.wsp_confirmed ? "Confirmado" : "Confirmar WSP",
      icon: MessageCircle,
    },
    { key: "preparing", label: "En plancha", icon: ChefHat },
    {
      key: "delivering",
      label: order.fulfillment_type === "delivery" ? "En reparto" : "Listo en local",
      icon: order.fulfillment_type === "delivery" ? Truck : Store,
    },
    { key: "completed", label: "Entregado", icon: CheckCircle2 },
  ] as const;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(order.whatsapp_message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyAlias = async () => {
    try {
      await navigator.clipboard.writeText(liveAlias);
      setCopiedAlias(true);
      window.setTimeout(() => setCopiedAlias(false), 2000);
    } catch {
      setCopiedAlias(false);
    }
  };

  if (expired) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="mood-name text-[1.875rem]">Este link ya venció</h1>
        <p className="mt-2 max-w-sm text-ink-soft">
          El pedido #{order.code} ya fue entregado. Por tu privacidad, el seguimiento deja de estar
          disponible 4 horas después. ¡Gracias por elegirnos!
        </p>
        <Link href="/" className="mood-btn mt-5">
          Volver a la carta
        </Link>
      </main>
    );
  }

  const delivery = order.fulfillment_type === "delivery";
  const feePending = delivery && order.delivery_fee <= 0;

  // Detalle del pedido: se ve en la espera y en el seguimiento
  const detailSection = (
    <section>
      <h2 className="mood-name text-[1.375rem] text-orange-deep">Tu pedido</h2>

      <ul className="mt-1 divide-y divide-line">
        {order.items.map((item, idx) => {
          const comment = stripAddonsFromComment(item.comment, item.addons);
          return (
            <li key={`${item.productId}-${idx}`} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <p className="mood-name text-[1.125rem]">
                  <span className="tabular-nums">{item.quantity}×</span> {item.name}
                  {(item.combo_items?.length || item.patties > 0) && (
                    <span className="ml-2 font-body text-sm font-bold normal-case">{item.variantLabel}</span>
                  )}
                </p>
                <p className="shrink-0 font-extrabold tabular-nums">{formatARS(item.unitPrice * item.quantity)}</p>
              </div>
              <div className="text-sm text-ink-soft tabular-nums">
                {item.combo_items?.map((sub, sIdx) => (
                  <p key={`${sub.productId}-${sIdx}`}>
                    {sub.quantity * item.quantity}× {sub.name}
                    {sub.patties > 0 ? ` (${sub.variantLabel})` : ""}
                  </p>
                ))}
                {item.addons?.map((addon) => (
                  <p key={addon.id}>
                    + {addon.quantity > 1 ? `${addon.quantity}× ` : ""}
                    {addon.name} ({formatARS(addon.unitPrice * addon.quantity)}
                    {item.quantity > 1 ? " c/u" : ""})
                  </p>
                ))}
              </div>
              {comment && <p className="mood-note mt-1.5">{comment}</p>}
            </li>
          );
        })}
      </ul>

      <dl className="border-t-2 border-ink pt-3 text-sm tabular-nums">
        <div className="flex justify-between gap-3 text-ink-soft">
          <dt>Subtotal</dt>
          <dd>{formatARS(order.subtotal)}</dd>
        </div>
        {delivery && (
          <div className="flex justify-between gap-3 text-ink-soft">
            <dt>Envío{order.delivery_zone_name ? ` (${order.delivery_zone_name})` : ""}</dt>
            <dd>{feePending ? "A confirmar por WhatsApp" : formatARS(order.delivery_fee)}</dd>
          </div>
        )}
        <div className="mt-1 flex justify-between gap-3 text-lg font-extrabold">
          <dt>{feePending ? "Total sin envío" : "Total"}</dt>
          <dd>{formatARS(order.total)}</dd>
        </div>
      </dl>

      <div className="mt-4 rounded-2xl border border-line bg-surface p-4 text-sm">
        <p className="text-base font-bold">
          {order.customer_name}
          {order.customer_phone.trim() ? ` · ${order.customer_phone}` : ""}
        </p>
        <p className="mt-2 flex items-start gap-2">
          {delivery ? <Truck className="mt-0.5 h-4 w-4 shrink-0" /> : <MapPin className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>
            {delivery ? (
              <>
                Envío{order.delivery_zone_name ? ` · ${order.delivery_zone_name}` : ""}:{" "}
                {order.address || "dirección a confirmar"}
                {order.address_notes?.trim() && (
                  <span className="block text-ink-soft">Referencia: {order.address_notes.trim()}</span>
                )}
              </>
            ) : (
              <>Retiro en el local: {livePickupAddress}</>
            )}
          </span>
        </p>

        {order.payment_method === "transfer" ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="min-w-0">
              <span className="font-bold">Pago por transferencia</span>
              <span className="block text-ink-soft">
                Alias: <span className="break-all font-mono font-bold text-ink">{liveAlias}</span>. Mandá el
                comprobante por WhatsApp.
              </span>
            </p>
            <button type="button" onClick={handleCopyAlias} className="mood-btn-2">
              {copiedAlias ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedAlias ? "Copiado" : "Copiar alias"}
            </button>
          </div>
        ) : (
          <p className="mt-3 border-t border-line pt-3 tabular-nums">
            <span className="font-bold">{order.payment_method === "card" ? "Pago con tarjeta o QR" : "Pago en efectivo"}</span>
            {order.payment_method === "cash" &&
              (cashChange > 0 && order.cash_tendered
                ? ` · Abonás ${formatARS(order.cash_tendered)}, vuelto ${formatARS(cashChange)}`
                : " · Pago justo")}
          </p>
        )}
      </div>
    </section>
  );

  const topBar = (
    <>
      <header className="mx-auto flex max-w-lg items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" aria-label="Burger Mood: volver a la carta" className="inline-flex min-h-11 items-center">
          <Wordmark className="text-2xl text-orange-deep" />
        </Link>
        <button type="button" onClick={chime.toggle} aria-pressed={chime.enabled} className="mood-btn-2">
          {chime.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          {chime.enabled ? "Con sonido" : "Sin sonido"}
        </button>
      </header>
      <div className="mood-diamonds" aria-hidden="true" />
    </>
  );

  const backLink = (
    <Link href="/" className="mood-link text-sm">
      <ArrowLeft className="h-4 w-4" />
      Volver a la carta
    </Link>
  );

  // Hasta que el local confirma la venta, el cliente solo ve que su pedido llegó.
  // Al confirmar, esta misma pantalla pasa sola al seguimiento.
  if (order.status === "pending_wsp" && !order.wsp_confirmed) {
    return (
      <div className="min-h-screen pb-12">
        {topBar}
        <main className="mx-auto max-w-lg space-y-6 px-4 pt-3">
          <section className="rounded-2xl bg-orange p-5 text-center">
            <h1 className="mood-name text-[2.5rem]">¡Tu pedido se envió con éxito!</h1>
            <p className="mt-2 text-lg font-bold tabular-nums">
              <span className="font-mono">#{order.code}</span> · {formatTimeAR(order.created_at)} hs
            </p>
            <div
              role="status"
              aria-live="polite"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-ink px-3 py-3 font-bold text-surface"
            >
              <Clock className="h-5 w-5 shrink-0 motion-safe:animate-pulse" />
              Esperando la confirmación del local…
            </div>
            <p className="mt-3 text-sm">
              No hace falta que hagas nada más. Cuando lo confirmen, esta pantalla se actualiza sola y vas a
              poder seguirlo paso a paso. Si el local te escribe, respondele por WhatsApp.
            </p>
            {chime.enabled && !chime.unlocked && (
              <p className="mt-2 text-sm">Tocá la pantalla una vez y te avisamos con un sonido cuando lo confirmen.</p>
            )}
          </section>

          <a href={waUrl} target="_blank" rel="noopener noreferrer" className="mood-btn-2 w-full">
            <MessageCircle className="h-4 w-4" />
            ¿No se abrió WhatsApp? Abrí el chat
          </a>

          {detailSection}
          {backLink}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12">
      {topBar}
      <main className="mx-auto max-w-lg space-y-6 px-4 pt-3">
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="mood-name text-[2.5rem]">
              Pedido <span className="font-mono normal-case">#{order.code}</span>
            </h1>
            <span className="text-sm font-bold text-ink-soft tabular-nums">{formatTimeAR(order.created_at)} hs</span>
          </div>

          <div
            role="status"
            aria-live="polite"
            className={`mt-3 flex items-start gap-3 rounded-2xl border-2 p-4 ${meta.tone}`}
          >
            <StatusIcon className="mt-0.5 h-6 w-6 shrink-0" />
            <div>
              <p className="text-lg font-extrabold leading-tight">{meta.label}</p>
              <p className="mt-1 text-sm text-ink">{meta.hint}</p>
            </div>
          </div>
          {chime.enabled && !chime.unlocked && order.status !== "completed" && order.status !== "cancelled" && (
            <p className="mt-2 text-sm text-ink-soft">
              Tocá la pantalla una vez y te avisamos con un sonido cuando cambie el estado.
            </p>
          )}

          {order.status !== "cancelled" && (
            <ol aria-label="Etapas del pedido" className="mt-3 grid grid-cols-4 gap-1.5">
              {progressSteps.map((step, idx) => {
                const done = idx < currentStepIdx;
                const current = idx === currentStepIdx;
                const StepIcon = done ? Check : step.icon;
                return (
                  <li
                    key={step.key}
                    aria-current={current ? "step" : undefined}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-center ${
                      current
                        ? "border-ink bg-ink text-surface"
                        : done
                          ? "border-orange-deep bg-orange-tint text-orange-deep"
                          : "border-line bg-surface text-ink-muted"
                    }`}
                  >
                    <StepIcon className="h-5 w-5" />
                    <span className="text-xs font-bold leading-tight">{step.label}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="mt-4 flex flex-col gap-2">
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="mood-btn w-full">
              <MessageCircle className="h-5 w-5" />
              Abrir pedido en WhatsApp
            </a>
            <button type="button" onClick={handleCopy} className="mood-btn-2 w-full">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Mensaje copiado" : "Copiar mensaje para WhatsApp"}
            </button>
          </div>
        </section>

        {detailSection}
        {backLink}
      </main>
    </div>
  );
}
