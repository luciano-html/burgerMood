"use client";

import React from "react";
import Link from "next/link";
import { BurgerMoodEmblem, Wordmark } from "@/components/BurgerMoodEmblem";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { Reveal } from "@/components/store/shared/Reveal";
import { INSTAGRAM_USER } from "@/lib/brand";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import type { StoreSettings } from "@/types/domain";

export function FooterV2({ settings, onReport }: { settings: StoreSettings; onReport: () => void }) {
  const phone = settings.whatsapp_number.replace(/\D/g, "").replace(/^549?/, "");
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.pickup_address)}`;
  return (
    <footer className="mt-10 border-t border-line py-8 text-sm text-ink-soft">
      <Reveal className="flex flex-wrap items-start justify-between gap-6">
        <p className="flex items-center gap-2">
          <BurgerMoodEmblem className="h-9 w-9" />
          <Wordmark className="text-xl text-ink" />
        </p>
        <div>
          <p className="font-bold text-ink">Horarios y entregas</p>
          <p className="tabular-nums">{settings.schedule_label}</p>
          <p>{settings.pickup_address}</p>
          <p className="flex flex-wrap gap-x-4">
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="mood-link">
              Cómo llegar
            </a>
            {phone && (
              <a
                href={buildWhatsappUrl(settings.whatsapp_number, "")}
                target="_blank"
                rel="noopener noreferrer"
                className="mood-link tabular-nums"
              >
                WhatsApp {phone}
              </a>
            )}
            <a
              href={`https://www.instagram.com/${INSTAGRAM_USER}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="mood-link"
            >
              Instagram
            </a>
          </p>
        </div>
      </Reveal>
      <p className="mt-4 flex flex-wrap items-center gap-x-5">
        <Link href="/privacidad" className="mood-link">
          Política de privacidad
        </Link>
        <button type="button" onClick={onReport} className="mood-link">
          ¿Algo no funciona? Avisanos
        </button>
      </p>
      <DeveloperCredit className="mt-2" />
    </footer>
  );
}
