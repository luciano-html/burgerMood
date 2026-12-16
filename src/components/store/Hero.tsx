"use client";

import React from "react";
import { ArrowDown, Clock, PackageSearch } from "lucide-react";
import { Wordmark } from "@/components/BurgerMoodEmblem";
import { StatusPill } from "@/components/store/StatusPill";
import type { Product, StoreSettings } from "@/types/domain";

interface HeroProps {
  product: Product | undefined;
  /** Ajustes sin recalcular: la pastilla necesita el próximo cambio de horario. */
  rawSettings: StoreSettings;
  isOpen: boolean;
  onLookup: () => void;
  /** Todas las hamburguesas vienen con papas: se dice en el sello. */
  allWithFries: boolean;
}

export function Hero({ product, rawSettings, isOpen, onLookup, allWithFries }: HeroProps) {
  return (
    <header className="mx-auto max-w-[1120px] px-4 pb-20 md:pb-24">
      <div className="flex items-center justify-between gap-2 py-2.5">
        <h1>
          <Wordmark className="text-xl text-orange-deep sm:text-2xl" />
        </h1>
        <div className="flex items-center gap-2">
          <StatusPill settings={rawSettings} />
          <button
            type="button"
            onClick={onLookup}
            aria-haspopup="dialog"
            aria-label="Mi pedido"
            className="mood-btn-2 max-[429px]:w-11 max-[429px]:px-0"
          >
            <PackageSearch className="h-4 w-4" />
            <span className="max-[429px]:hidden">Mi pedido</span>
          </button>
        </div>
      </div>

      {!isOpen && (
        <div role="status" className="mt-1 flex items-start gap-3 rounded-2xl bg-ink px-4 py-3 text-surface">
          <Clock className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="text-base font-bold">Ahora estamos cerrados</p>
            <p className="text-sm">{rawSettings.closed_message || rawSettings.schedule_label}</p>
          </div>
        </div>
      )}

      <div className="grid gap-x-8 pt-3 md:min-h-[520px] md:grid-cols-2 md:grid-rows-[1fr,auto,auto,1fr] md:pt-0">
        <p className="tc-up poster text-[clamp(4rem,17vw,7.5rem)] leading-[0.88] md:row-start-2 md:self-end">
          Pedí tu
          <br />
          mood.
        </p>

        <div className="flex items-center justify-center md:col-start-2 md:row-span-4 md:row-start-1">
          {/* Dos aros finos detrás de la burger y el sello, como en la v2 */}
          <div className="relative flex aspect-square h-[min(340px,38vh)] max-w-full items-center justify-center md:h-[460px]">
            <span aria-hidden="true" className="absolute aspect-square h-full rounded-full border border-line-strong/30" />
            <span aria-hidden="true" className="absolute aspect-square h-[84%] rounded-full border border-line-strong/20" />
            {product && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image_url}
                alt={`Hamburguesa ${product.name}`}
                fetchPriority="high"
                className="tc-hero-img relative h-full w-full object-contain [scale:1.08]"
              />
            )}
            {allWithFries && (
              <p className="poster absolute right-0 top-[4%] flex h-16 w-16 rotate-12 items-center justify-center rounded-full bg-orange text-center text-lg uppercase leading-none text-ink sm:h-24 sm:w-24 sm:text-2xl">
                Con
                <br />
                papas
              </p>
            )}
          </div>
        </div>

        <div className="tc-up tc-up-2 md:row-start-3 md:mt-8">
          <a
            href="#carta"
            onClick={(event) => {
              // Lleva a la primera sección con el filtro pegado arriba, igual que tocar su píldora
              const first = document.querySelector<HTMLElement>('#carta [id^="seccion-"]');
              if (!first) return;
              event.preventDefault();
              first.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="mood-btn min-h-14 w-full text-lg sm:w-auto sm:px-8"
          >
            Elegí tu burger
            <ArrowDown className="h-5 w-5" />
          </a>
          <p className="mt-3 text-center text-sm font-bold text-ink-soft sm:text-left">
            Mejor hamburguesa del Burger Festival SF 2026
          </p>
        </div>
      </div>
    </header>
  );
}
