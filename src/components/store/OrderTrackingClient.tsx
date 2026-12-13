"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Bell, BellOff, Check, Clock, Copy, MapPin, MessageCircle, Truck } from "lucide-react";
import { Wordmark } from "@/components/BurgerMoodEmblem";
import { useOrderTracking, type TrackingProps } from "@/components/store/hooks/useOrderTracking";
import { StoreShell } from "@/components/store/StoreShell";
import { stripAddonsFromComment } from "@/lib/addons";
import { demoHome } from "@/lib/demo-version";
import { formatARS, formatTimeAR } from "@/lib/format";

export function OrderTrackingClient(props: TrackingProps) {
  const {
    order,
    expired,
    chime,
    meta,
    currentStepIdx,
    progressSteps,
    waiting,
    waUrl,
    chatUrl,
    cashChange,
    delivery,
    feePending,
    alias,
    pickupAddress,
    copied,
    copiedAlias,
    copyMessage,
    copyAlias,
  } = useOrderTracking(props);
  const StatusIcon = meta.icon;
  const home = demoHome("v1");

  if (expired) {
    return (
      <StoreShell>
        <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <h1 className="poster text-[2.5rem] leading-none">Este link ya venció</h1>
          <p className="mt-3 max-w-sm text-ink-soft">
            El pedido #{order.code} ya fue entregado. Por tu privacidad, el seguimiento deja de estar disponible 4
            horas después. ¡Gracias por elegirnos!
          </p>
          <Link href={home} className="mood-btn mt-5">
            Volver a la carta
          </Link>
        </main>
      </StoreShell>
    );
  }

  // Detalle del pedido: se ve en la espera y en el seguimiento
  const detailSection = (
    <section>
      <h2 className="poster text-2xl">Tu pedido</h2>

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
              <>Retiro en el local: {pickupAddress}</>
            )}
          </span>
        </p>

        {order.payment_method === "transfer" ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="min-w-0">
              <span className="font-bold">Pago por transferencia</span>
              <span className="block text-ink-soft">
                Alias: <span className="break-all font-mono font-bold text-ink">{alias}</span>.{" "}
                {!feePending && "Mandá el comprobante por WhatsApp."}
              </span>
              {feePending && (
                <span className="mt-1 block font-bold text-warn">
                  Esperá el total con envío antes de transferir.
                </span>
              )}
            </p>
            <button type="button" onClick={copyAlias} className="mood-btn-2">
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
        <Link href={home} aria-label="Burger Mood: volver a la carta" className="inline-flex min-h-11 items-center">
          <Wordmark className="text-2xl text-orange-deep" />
        </Link>
        <button type="button" onClick={chime.toggle} aria-pressed={chime.enabled} className="mood-btn-2">
          {chime.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          {chime.enabled ? "Con sonido" : "Sin sonido"}
        </button>
      </header>
    </>
  );

  const backLink = (
    <Link href={home} className="mood-link text-sm">
      <ArrowLeft className="h-4 w-4" />
      Volver a la carta
    </Link>
  );

  // Hasta que el local confirma la venta, el cliente solo ve que su pedido llegó.
  // Al confirmar, esta misma pantalla pasa sola al seguimiento.
  if (waiting) {
    return (
      <StoreShell className="pb-12">
        {topBar}
        <main className="mx-auto max-w-lg space-y-6 px-4 pt-3">
          <section className="rounded-2xl bg-night p-5 text-center text-surface on-ink">
            <h1 className="poster text-[2.75rem] leading-none">Recibimos tu pedido</h1>
            <p className="mt-2 text-lg font-bold tabular-nums">
              <span className="font-mono">#{order.code}</span> · {formatTimeAR(order.created_at)} hs
            </p>
            <p className="mt-3 text-night-soft">Falta un paso: mandanos el mensaje por WhatsApp.</p>
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="mood-btn mt-3 min-h-14 w-full text-lg">
              <MessageCircle className="h-5 w-5" />
              Mandalo por WhatsApp
            </a>
            <div
              role="status"
              aria-live="polite"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-night-raised px-3 py-3 font-bold"
            >
              <Clock className="h-5 w-5 shrink-0 motion-safe:animate-pulse" />
              Esperando la confirmación del local…
            </div>
            <p className="mt-3 text-sm text-night-soft">
              Si ya lo mandaste, no hace falta que hagas nada más: esta pantalla se actualiza sola.
            </p>
            {chime.enabled && !chime.unlocked && (
              <p className="mt-2 text-sm text-night-soft">
                Tocá la pantalla una vez y te avisamos con un sonido cuando lo confirmen.
              </p>
            )}
          </section>

          {detailSection}
          {backLink}
        </main>
      </StoreShell>
    );
  }

  return (
    <StoreShell className="pb-12">
      {topBar}
      <main className="mx-auto max-w-lg space-y-6 px-4 pt-3">
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="poster text-[2.5rem] leading-none">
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

          <div className="mt-4">
            <a href={chatUrl} target="_blank" rel="noopener noreferrer" className="mood-btn w-full">
              <MessageCircle className="h-5 w-5" />
              Escribir al local
            </a>
            <div className="mt-1 flex flex-wrap justify-center gap-x-5 text-sm">
              <a href={waUrl} target="_blank" rel="noopener noreferrer" className="mood-link">
                Reenviar mi pedido
              </a>
              <button type="button" onClick={copyMessage} className="mood-link">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? "Mensaje copiado" : "Copiar mensaje"}
              </button>
            </div>
          </div>
        </section>

        {detailSection}
        {backLink}
      </main>
    </StoreShell>
  );
}
