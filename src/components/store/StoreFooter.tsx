"use client";

import React from "react";
import Link from "next/link";
import { ArrowUp, Instagram, MapPin, MessageCircle } from "lucide-react";
import { BrandLogo } from "@/components/BurgerMoodEmblem";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { Reveal } from "@/components/store/shared/Reveal";
import { INSTAGRAM_USER, STORE_NAME } from "@/lib/brand";
import { getDeliveryFromPrice } from "@/lib/delivery";
import { formatARS } from "@/lib/format";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import type { StoreSettings } from "@/types/domain";

const WEEK = [
  [1, "Lunes"],
  [2, "Martes"],
  [3, "Miércoles"],
  [4, "Jueves"],
  [5, "Viernes"],
  [6, "Sábado"],
  [0, "Domingo"],
] as const;

/** Día de la semana en Argentina (UTC-3 fijo, igual que el horario automático). */
const todayAR = () => new Date(Date.now() - 3 * 60 * 60 * 1000).getUTCDay();

export function StoreFooter({ settings, onReport }: { settings: StoreSettings; onReport: () => void }) {
  const today = todayAR();
  const phone = settings.whatsapp_number.replace(/\D/g, "").replace(/^549?/, "");
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.pickup_address)}`;
  const link = "inline-flex min-h-11 items-center gap-2 font-bold text-surface underline underline-offset-4";

  return (
    <footer className="on-ink bg-night-deep text-night-soft">
      <Reveal className="mx-auto grid max-w-[1120px] gap-10 px-4 py-12 md:grid-cols-3">
        <div>
          <p className="flex items-center justify-between gap-4">
            <BrandLogo className="w-[200px] text-surface sm:w-[220px]" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/brand/seal-buen-momento-color.svg"
              alt=""
              aria-hidden="true"
              className="v1-spin h-24 w-24 shrink-0 md:h-28 md:w-28"
            />
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="#carta" className="mood-btn">
              Hacer mi pedido
              <ArrowUp className="h-4 w-4" />
            </a>
            <a
              href={`https://www.instagram.com/${INSTAGRAM_USER}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-night-line px-4 text-sm font-bold text-surface hover:bg-night-raised"
            >
              <Instagram className="h-4 w-4" />@{INSTAGRAM_USER}
            </a>
          </div>
        </div>

        <div>
          <h2 className="text-lg font-bold text-surface">Dónde estamos</h2>
          <p className="mt-2 text-3xl font-bold leading-tight tracking-[-0.02em] text-surface">{settings.pickup_address}</p>
          <a href={mapUrl} target="_blank" rel="noopener noreferrer" className={`${link} mt-2`}>
            <MapPin className="h-4 w-4" />
            Cómo llegar
          </a>
          <p className="text-sm tabular-nums">
            Retiro sin cargo · Envío desde {formatARS(getDeliveryFromPrice(settings))}
          </p>
          {phone && (
            <a
              href={buildWhatsappUrl(settings.whatsapp_number, "")}
              target="_blank"
              rel="noopener noreferrer"
              className={`${link} tabular-nums`}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp {phone}
            </a>
          )}
        </div>

        <div>
          <h2 className="text-lg font-bold text-surface">Horarios</h2>
          {settings.auto_schedule && settings.weekly_schedule?.length === 7 ? (
            <dl className="mt-2 text-sm tabular-nums">
              {WEEK.map(([day, label]) => {
                const info = settings.weekly_schedule[day];
                return (
                  <div
                    key={day}
                    className={`flex justify-between gap-3 border-b border-night-line py-2 ${
                      day === today ? "font-bold text-orange" : ""
                    }`}
                  >
                    <dt>
                      {label}
                      {day === today ? " (hoy)" : ""}
                    </dt>
                    <dd>{info.enabled ? `${info.open} a ${info.close}` : "Cerrado"}</dd>
                  </div>
                );
              })}
            </dl>
          ) : (
            <p className="mt-2 tabular-nums">{settings.schedule_label}</p>
          )}
        </div>
      </Reveal>

      <div className="mx-auto max-w-[1120px] border-t border-night-line px-4 pb-24 pt-4 text-sm md:pb-4">
        <p className="flex flex-wrap items-center gap-x-5">
          <span>{STORE_NAME} · Santo Tomé</span>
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
