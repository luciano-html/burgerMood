"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Bell, BellOff, Check, Clock, Copy, MapPin, MessageCircle, Truck } from "lucide-react";
import { Wordmark } from "@/components/BurgerMoodEmblem";
import { useOrderTracking, type TrackingProps } from "@/components/store/hooks/useOrderTracking";
import { StoreShellV3 } from "@/components/store/v3/StoreShellV3";
import { stripAddonsFromComment } from "@/lib/addons";
import { demoHome } from "@/lib/demo-version";
import { formatARS, formatTimeAR } from "@/lib/format";

export function TrackingV3(props: TrackingProps) {
  const t = useOrderTracking(props);
  const { order, chime, meta, delivery, feePending } = t;
  const StatusIcon = meta.icon;
  const home = demoHome("v3");
  const card = "v3-up rounded-2xl border border-line bg-surface p-4";

  if (t.expired) {
    return (
      <StoreShellV3>
        <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <h1 className="v3-display text-6xl">Este link ya venció</h1>
          <p className="mt-3 max-w-sm text-ink-soft">
            El pedido #{order.code} ya fue entregado. Por tu privacidad, el seguimiento deja de estar disponible 4 horas
            después. ¡Gracias por elegirnos!
          </p>
          <Link href={home} className="mood-btn mt-5">
            Volver a la carta
          </Link>
        </main>
      </StoreShellV3>
    );
  }

  const progress = Math.max(0, t.currentStepIdx) / (t.progressSteps.length - 1);

  return (
    <StoreShellV3 className="pb-12">
      <header className="flex h-16 items-center justify-between gap-3 border-b border-line px-4">
        <Link href={home} aria-label="Burger Mood: volver a la carta" className="inline-flex min-h-11 items-center">
          <Wordmark className="text-2xl text-orange-deep" />
        </Link>
        <button type="button" onClick={chime.toggle} aria-pressed={chime.enabled} className="mood-btn-2">
          {chime.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          {chime.enabled ? "Con sonido" : "Sin sonido"}
        </button>
      </header>

      <section className="bg-orange px-4 py-8 text-center text-ink">
        <h1 className="v3-display v3-up text-6xl">{t.waiting ? "Recibimos tu pedido" : meta.label}</h1>
        <p className="v3-up v3-up-1 mt-2 font-bold tabular-nums">
          <span className="font-mono">#{order.code}</span> · {formatTimeAR(order.created_at)} hs
        </p>
        {t.waiting ? (
          <div className="v3-up v3-up-2 mx-auto max-w-sm">
            <p className="mt-3">Falta un paso: mandanos el mensaje por WhatsApp.</p>
            <a href={t.waUrl} target="_blank" rel="noopener noreferrer" className="mood-btn mt-3 min-h-14 w-full !bg-ink text-lg !text-surface">
              <MessageCircle className="h-5 w-5" />
              Mandalo por WhatsApp
            </a>
            <p role="status" aria-live="polite" className="mt-4 flex items-center justify-center gap-2 font-bold">
              <Clock className="h-5 w-5 shrink-0 motion-safe:animate-pulse" />
              Esperando la confirmación del local…
            </p>
            <p className="mt-2 text-sm">
              Si ya lo mandaste, no hace falta que hagas nada más: esta pantalla se actualiza sola.
            </p>
          </div>
        ) : (
          <p role="status" aria-live="polite" className="v3-up v3-up-2 mt-3 flex items-center justify-center gap-2 font-medium">
            <StatusIcon className="h-5 w-5 shrink-0" />
            {meta.hint}
          </p>
        )}
      </section>

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-4">
        {!t.waiting && (
          <section className={card}>
            {order.status !== "cancelled" && (
              <div className="relative">
                <span aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-5 h-1 bg-line">
                  <span
                    className="block h-full origin-left bg-orange transition-transform duration-500 motion-reduce:transition-none"
                    style={{ transform: `scaleX(${progress})` }}
                  />
                </span>
                <ol aria-label="Etapas del pedido" className="relative grid grid-cols-4">
                  {t.progressSteps.map((step, index) => {
                    const done = index < t.currentStepIdx;
                    const current = index === t.currentStepIdx;
                    const Icon = done ? Check : step.icon;
                    return (
                      <li key={step.key} aria-current={current ? "step" : undefined} className="flex flex-col items-center gap-1 text-center">
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full ${
                            current ? "v3-pop bg-orange text-ink" : done ? "bg-ink text-surface" : "bg-sunken text-ink-muted"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className={`text-xs ${current ? "font-extrabold" : "text-ink-soft"}`}>{step.label}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
            <a href={t.chatUrl} target="_blank" rel="noopener noreferrer" className="mood-btn mt-4 w-full">
              <MessageCircle className="h-5 w-5" />
              Escribir al local
            </a>
            <div className="mt-1 flex flex-wrap justify-center gap-x-5 text-sm">
              <a href={t.waUrl} target="_blank" rel="noopener noreferrer" className="mood-link">
                Reenviar mi pedido
              </a>
              <button type="button" onClick={t.copyMessage} className="mood-link">
                {t.copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {t.copied ? "Mensaje copiado" : "Copiar mensaje"}
              </button>
            </div>
          </section>
        )}

        {chime.enabled && !chime.unlocked && order.status !== "completed" && order.status !== "cancelled" && (
          <p className="text-center text-sm text-ink-soft">
            Tocá la pantalla una vez y te avisamos con un sonido cuando cambie el estado.
          </p>
        )}

        <section className={`${card} v3-up-1`}>
          <h2 className="v3-display text-3xl">Tu pedido</h2>
          <ul className="divide-y divide-line">
            {order.items.map((item, index) => {
              const comment = stripAddonsFromComment(item.comment, item.addons);
              return (
                <li key={`${item.productId}-${index}`} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold">
                      <span className="tabular-nums">{item.quantity}×</span> {item.name}
                      {(item.combo_items?.length || item.patties > 0) && (
                        <span className="font-medium text-ink-soft"> · {item.variantLabel}</span>
                      )}
                    </p>
                    <p className="shrink-0 font-extrabold tabular-nums">{formatARS(item.unitPrice * item.quantity)}</p>
                  </div>
                  <div className="text-sm text-ink-soft tabular-nums">
                    {item.combo_items?.map((sub, i) => (
                      <p key={`${sub.productId}-${i}`}>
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
          <dl className="border-t border-line pt-3 text-sm tabular-nums">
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
            <div className="flex justify-between gap-3 text-lg font-extrabold">
              <dt>{feePending ? "Total sin envío" : "Total"}</dt>
              <dd>{formatARS(order.total)}</dd>
            </div>
          </dl>
        </section>

        <section className={`${card} v3-up-2 space-y-3 text-sm`}>
          <p className="text-base font-bold">
            {order.customer_name}
            {order.customer_phone.trim() ? ` · ${order.customer_phone}` : ""}
          </p>
          <p className="flex items-start gap-2">
            {delivery ? <Truck className="mt-0.5 h-4 w-4 shrink-0" /> : <MapPin className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>
              {delivery ? (
                <>
                  Envío: {order.address || "dirección a confirmar"}
                  {order.address_notes?.trim() && (
                    <span className="block text-ink-soft">Referencia: {order.address_notes.trim()}</span>
                  )}
                </>
              ) : (
                <>Retiro en el local: {t.pickupAddress}</>
              )}
            </span>
          </p>
          {order.payment_method === "transfer" ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <p className="min-w-0">
                <span className="font-bold">Pago por transferencia</span>
                <span className="block text-ink-soft">
                  Alias: <span className="break-all font-mono font-bold text-ink">{t.alias}</span>.{" "}
                  {!feePending && "Mandá el comprobante por WhatsApp."}
                </span>
                {feePending && (
                  <span className="mt-1 block font-bold text-warn">Esperá el total con envío antes de transferir.</span>
                )}
              </p>
              <button type="button" onClick={t.copyAlias} className="mood-btn-2">
                {t.copiedAlias ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {t.copiedAlias ? "Copiado" : "Copiar alias"}
              </button>
            </div>
          ) : (
            <p className="border-t border-line pt-3 tabular-nums">
              <span className="font-bold">{order.payment_method === "card" ? "Pago con tarjeta o QR" : "Pago en efectivo"}</span>
              {order.payment_method === "cash" &&
                (t.cashChange > 0 && order.cash_tendered
                  ? ` · Abonás ${formatARS(order.cash_tendered)}, vuelto ${formatARS(t.cashChange)}`
                  : " · Pago justo")}
            </p>
          )}
        </section>

        <Link href={home} className="mood-link text-sm">
          <ArrowLeft className="h-4 w-4" />
          Volver a la carta
        </Link>
      </main>
    </StoreShellV3>
  );
}
