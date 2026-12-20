"use client";

import React from "react";
import { ArrowDown, Award, ShoppingBag, SlidersHorizontal } from "lucide-react";
import { StatusPill } from "@/components/store/StatusPill";
import { responsiveImage } from "@/lib/image-src";
import type { Product, StoreSettings } from "@/types/domain";

interface HeroV2Props {
  product: Product | undefined;
  rawSettings: StoreSettings;
  isOpen: boolean;
  /** Todas las hamburguesas vienen con papas: se puede decir en el sello. */
  allWithFries: boolean;
}

export function HeroV2({ product, rawSettings, isOpen, allWithFries }: HeroV2Props) {
  return (
    <>
      {!isOpen && (
        <div role="status" className="mb-3 rounded-2xl bg-ink px-4 py-3 text-surface">
          <p className="font-bold">Ahora estamos cerrados</p>
          <p className="text-sm">{rawSettings.closed_message || rawSettings.schedule_label}</p>
        </div>
      )}
      <section className="relative grid grid-cols-[1.1fr,1fr] items-center gap-2 overflow-hidden rounded-2xl bg-sunken p-4 sm:p-8 md:grid-cols-2">
        <div>
          <p className="v2-display tc-up text-[clamp(2.5rem,10vw,5rem)]">
            Hoy pinta <span className="text-orange-deep">burger.</span>
          </p>
          <p className="tc-up tc-up-1 mt-2 max-w-sm text-sm text-ink-soft sm:text-base">
            Elegí, armala a tu gusto y mandá el pedido por WhatsApp.
          </p>
          <a
            href="#menu"
            className="tc-up tc-up-2 mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-ink px-5 font-bold text-surface hover:bg-ink-soft"
          >
            Ver el menú
            <ArrowDown className="h-4 w-4" />
          </a>
          <div className="tc-up tc-up-2 mt-4">
            <StatusPill settings={rawSettings} />
          </div>
        </div>

        <div className="relative flex aspect-square items-center justify-center md:aspect-[4/3]">
          <span aria-hidden="true" className="absolute aspect-square h-full rounded-full border border-line-strong/30" />
          <span aria-hidden="true" className="absolute aspect-square h-[84%] rounded-full border border-line-strong/20" />
          {product && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              {...responsiveImage(product.image_url, "(min-width: 768px) 480px, 45vw")}
              alt={`Hamburguesa ${product.name}`}
              fetchPriority="high"
              className="tc-hero-img relative h-full w-full object-contain [scale:1.08]"
            />
          )}
          {allWithFries && (
            <p className="v2-display absolute right-0 top-0 flex h-16 w-16 rotate-12 items-center justify-center rounded-full bg-orange text-center text-lg leading-none text-ink sm:h-24 sm:w-24 sm:text-2xl">
              Con
              <br />
              papas
            </p>
          )}
        </div>
      </section>

      <ul className="tc-up tc-up-2 grid grid-cols-2 gap-3 py-4 text-sm sm:flex sm:justify-center sm:gap-10">
        <li className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 shrink-0 text-orange-deep" />
          <span>
            <strong>Envío o retiro</strong>
          </span>
        </li>
        <li className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 shrink-0 text-orange-deep" />
          <span>
            <strong>A tu manera:</strong> sacá y sumá
          </span>
        </li>
        <li className="col-span-2 flex items-center gap-2">
          <Award className="h-5 w-5 shrink-0 text-orange-deep" />
          <span>Mejor hamburguesa del Burger Festival SF 2026</span>
        </li>
      </ul>
    </>
  );
}
