"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Bell, BellOff, Check, Clock, Copy, MapPin, MessageCircle, Truck } from "lucide-react";
import { BurgerMoodEmblem, Wordmark } from "@/components/BurgerMoodEmblem";
import { useOrderTracking, type TrackingProps } from "@/components/store/hooks/useOrderTracking";
import { StoreShellV2 } from "@/components/store/v2/StoreShellV2";
import { stripAddonsFromComment } from "@/lib/addons";
import { demoHome } from "@/lib/demo-version";
import { formatARS, formatTimeAR } from "@/lib/format";

export function TrackingV2(props: TrackingProps) {
  const t = useOrderTracking(props);
  const { order, chime, meta, delivery, feePending } = t;
  const StatusIcon = meta.icon;
  const home = demoHome("v2");
  const card = "rounded-2xl border border-line bg-surface p-4";

  if (t.expired) {
    return (
      <StoreShellV2>
        <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <h1 className="v2-display text-[2.75rem]">Este link ya venció</h1>
          <p className="mt-3 max-w-sm text-ink-soft">
            El pedido #{order.code} ya fue entregado. Por tu privacidad, el seguimiento deja de estar disponible 4 horas
            después. ¡Gracias por elegirnos!
          </p>
          <Link href={home} className="mood-btn mt-5">
            Volver al menú
          </Link>
        </main>
      </StoreShellV2>
    );
  }

  return (
    <StoreShellV2 className="pb-12">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-lg items-center justify-between gap-3 px-4">
          <Link href={home} aria-label="Burger Mood: volver al menú" className="inline-flex min-h-11 items-center gap-2">
            <BurgerMoodEmblem className="h-9 w-9" />
            <Wordmark className="text-xl" />
          </Link>
          <button type="button" onClick={chime.toggle} aria-pressed={chime.enabled} className="mood-btn-2">
            {chime.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            {chime.enabled ? "Con sonido" : "Sin sonido"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-4">
        {t.waiting ? (
          <section className="rounded-2xl bg-sunken p-5 text-center">
            <h1 className="v2-display text-[3rem]">
              Recibimos <span className="text-orange-deep">tu pedido</span>
            </h1>
            <p className="mt-1 font-bold tabular-nums">
              <span className="font-mono">#{order.code}</span> · {formatTimeAR(order.created_at)} hs
            </p>
            <p className="mt-3 text-ink-soft">Falta un paso: mandanos el mensaje por WhatsApp.</p>
            <a href={t.waUrl} target="_blank" rel="noopener noreferrer" className="mood-btn mt-3 min-h-14 w-full text-lg">
              <MessageCircle className="h-5 w-5" />
              Mandalo por WhatsApp
            </a>
            <p role="status" aria-live="polite" className="mt-4 flex items-center justify-center gap-2 font-bold">
              <Clock className="h-5 w-5 shrink-0 motion-safe:animate-pulse" />
              Esperando la confirmación del local…
            </p>
            <p className="mt-2 text-sm text-ink-soft">
              Si ya lo mandaste, no hace falta que hagas nada más: esta pantalla se actualiza sola.
            </p>
          </section>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-2">
              <h1 className="v2-display text-[2.75rem]">
                Pedido <span className="text-orange-deep">#{order.code}</span>
              </h1>
              <span className="text-sm font-bold text-ink-soft tabular-nums">{formatTimeAR(order.created_at)} hs</span>
            </div>
            <section className={card}>
              <div role="status" aria-live="polite" className={`flex items-start gap-3 rounded-xl border-2 p-3 ${meta.tone}`}>
                <StatusIcon className="mt-0.5 h-6 w-6 shrink-0" />
                <div>
                  <p className="text-lg font-extrabold leading-tight">{meta.label}</p>
                  <p className="mt-1 text-sm text-ink">{meta.hint}</p>
                </div>
              </div>
              {order.status !== "cancelled" && (
                <ol aria-label="Etapas del pedido" className="mt-4">
                  {t.progressSteps.map((step, index) => {
                    const done = index < t.currentStepIdx;
                    const current = index === t.currentStepIdx;
                    const Icon = done ? Check : step.icon;
                    const last = index === t.progressSteps.length - 1;
                    return (
                      <li key={step.key} aria-current={current ? "step" : undefined} className="flex gap-3">
                        <span className="flex flex-col items-center">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-full ${
                              current ? "bg-orange text-ink" : done ? "bg-ink text-surface" : "bg-sunken text-ink-muted"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          {!last && <span aria-hidden="true" className={`h-5 w-0.5 ${done ? "bg-ink" : "bg-line"}`} />}
                        </span>
                        <span className={`pt-2 text-sm ${current ? "font-extrabold" : "text-ink-soft"}`}>{step.label}</span>
                      </li>
                    );
                  })}
                </ol>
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
          </>
        )}

        {chime.enabled && !chime.unlocked && order.status !== "completed" && order.status !== "cancelled" && (
          <p className="text-center text-sm text-ink-soft">
            Tocá la pantalla una vez y te avisamos con un sonido cuando cambie el estado.
          </p>
        )}

        <section className={card}>
          <h2 className="text-lg font-extrabold">Tu pedido</h2>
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

        <section className={`${card} space-y-3 text-sm`}>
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
          Volver al menú
        </Link>
      </main>
    </StoreShellV2>
  );
}
