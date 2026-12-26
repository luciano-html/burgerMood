"use client";

import React from "react";
import { ReceiptText, UserRound } from "lucide-react";
import { BurgerMoodEmblem, Wordmark } from "@/components/BurgerMoodEmblem";
import { ThemeToggle } from "@/components/store/ThemeToggle";
import { getDeliveryFromPrice } from "@/lib/delivery";
import { formatARS } from "@/lib/format";
import type { StoreSettings } from "@/types/domain";

interface HeaderV2Props {
  settings: StoreSettings;
  onOrders: () => void;
  onMyData: () => void;
}

export function HeaderV2({ settings, onOrders, onMyData }: HeaderV2Props) {
  const action =
    "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-bold hover:bg-sunken";
  const navLink = "inline-flex min-h-11 items-center text-sm font-bold hover:text-orange-deep";
  return (
    <>
      <p className="franja-anuncio bg-orange px-4 py-2 text-center text-xs font-bold uppercase tracking-wide text-ink tabular-nums">
        Envío desde {formatARS(getDeliveryFromPrice(settings))} · Retiro sin cargo
      </p>
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-2 px-4">
          <h1 className="flex items-center gap-2">
            <BurgerMoodEmblem className="h-9 w-9" />
            <Wordmark className="text-xl max-[419px]:sr-only" />
          </h1>
          <nav aria-label="Principal" className="hidden gap-8 md:flex">
            <a href="#menu" className={navLink}>
              El menú
            </a>
            <a href="#como-pedir" className={navLink}>
              Cómo pedir
            </a>
          </nav>
          <div className="flex gap-2">
            <ThemeToggle variant="inline" className="border border-line bg-surface hover:bg-sunken" />
            <button type="button" onClick={onOrders} aria-haspopup="dialog" aria-label="Mis pedidos" className={action}>
              <ReceiptText className="h-4 w-4" />
              <span className="hidden sm:inline">Mis pedidos</span>
            </button>
            <button type="button" onClick={onMyData} aria-haspopup="dialog" aria-label="Mis datos" className={action}>
              <UserRound className="h-4 w-4" />
              <span className="hidden sm:inline">Mis datos</span>
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
