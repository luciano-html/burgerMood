"use client";

import React from "react";
import Link from "next/link";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { StatusPill } from "@/components/store/StatusPill";
import { Reveal } from "@/components/store/v3/Reveal";
import { INSTAGRAM_USER } from "@/lib/brand";
import { getDeliveryFromPrice } from "@/lib/delivery";
import { formatARS } from "@/lib/format";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import type { Product, StoreSettings } from "@/types/domain";

export function HeroV3({ product, rawSettings, isOpen }: { product?: Product; rawSettings: StoreSettings; isOpen: boolean }) {
  return (
    // El fondo que asoma bajo el corte es el de la carta
    <div className="bg-carta dark:bg-paper">
      <section className="portada-diagonal relative overflow-hidden bg-paper pb-8 dark:bg-sunken">
        <p aria-hidden="true" className="v3-display pointer-events-none absolute bottom-6 left-0 whitespace-nowrap text-[clamp(7rem,18vw,14rem)] text-ink/[0.05]">
          Burger Mood
        </p>
        <div className="relative mx-auto grid max-w-[1120px] items-center gap-4 px-4 py-8 md:min-h-[520px] md:grid-cols-2">
          <div>
            {!isOpen && (
              <p role="status" className="mb-4 rounded-lg bg-ink px-3 py-2 text-sm font-bold text-surface">
                Ahora estamos cerrados. {rawSettings.closed_message || rawSettings.schedule_label}
              </p>
            )}
            <p className="v3-display v3-up text-[clamp(4rem,17vw,7.5rem)] !leading-[0.88]">
              Dale al
              <br />
              <span className="text-orange-deep">mood.</span>
            </p>
            <p className="v3-up v3-up-1 mt-4 max-w-sm text-sm text-ink-soft sm:text-base">
              Hamburguesas con papas. Armala como quieras y mandá el pedido por WhatsApp.
            </p>
            <div className="v3-up v3-up-2 mt-6 flex flex-wrap gap-2">
              <a href="#carta" className="mood-btn uppercase">
                Ver la carta
              </a>
            </div>
          </div>
          <div className="relative flex items-center justify-center">
            <span aria-hidden="true" className="v3-glow absolute aspect-square w-[95%] max-w-[560px] rounded-full" />
            {product && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image_url}
                alt={`Hamburguesa ${product.name}`}
                fetchPriority="high"
                className="v3-hero-img relative h-[min(340px,40vh)] w-full object-contain md:h-[440px]"
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export function InfoV3({ settings, rawSettings, onReport }: { settings: StoreSettings; rawSettings: StoreSettings; onReport: () => void }) {
  const phone = settings.whatsapp_number.replace(/\D/g, "").replace(/^549?/, "");
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.pickup_address)}`;
  const link = "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-orange";
  const head = "text-xs font-bold uppercase tracking-wider text-night-soft";
  return (
    <footer id="info" className="on-ink scroll-mt-16 bg-night pb-28 pt-16 text-surface">
      <div className="mx-auto max-w-[1120px] px-4">
        <Reveal>
          <h2 className="v3-display text-6xl">
            Horarios y
            <br />
            ubicación.
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-px border-y border-night-line bg-night-line sm:grid-cols-2 lg:grid-cols-4">
          <Reveal className="space-y-2 bg-night py-6 sm:px-5">
            <h3 className={head}>Horarios</h3>
            <p className="tabular-nums">{settings.schedule_label}</p>
            <div className="text-ink">
              <StatusPill settings={rawSettings} />
            </div>
          </Reveal>
          <Reveal delay={90} className="space-y-1 bg-night py-6 sm:px-5">
            <h3 className={head}>Dónde estamos</h3>
            <p>{settings.pickup_address}</p>
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={link}>
              Cómo llegar
            </a>
          </Reveal>
          <Reveal delay={180} className="bg-night py-6 sm:px-5">
            <h3 className={head}>Contacto</h3>
            {phone && (
              <p>
                <a href={buildWhatsappUrl(settings.whatsapp_number, "")} target="_blank" rel="noopener noreferrer" className={`${link} tabular-nums`}>
                  WhatsApp {phone}
                </a>
              </p>
            )}
            <p>
              <a href={`https://www.instagram.com/${INSTAGRAM_USER}/`} target="_blank" rel="noopener noreferrer" className={link}>
                @{INSTAGRAM_USER}
              </a>
            </p>
          </Reveal>
          <Reveal delay={270} className="space-y-1 bg-night py-6 sm:px-5">
            <h3 className={head}>Delivery</h3>
            <p className="tabular-nums">Envío desde {formatARS(getDeliveryFromPrice(settings))}.</p>
            <p className="text-sm text-night-soft">El monto exacto se confirma por WhatsApp. Retiro sin cargo.</p>
          </Reveal>
        </div>
        <p className="mt-6 flex flex-wrap items-center gap-x-5 text-sm">
          <Link href="/privacidad" className={link}>
            Política de privacidad
          </Link>
          <button type="button" onClick={onReport} className={link}>
            ¿Algo no funciona? Avisanos
          </button>
        </p>
        <div className="[&_a]:!text-orange [&_p]:!text-night-soft">
          <DeveloperCredit />
        </div>
      </div>
    </footer>
  );
}
