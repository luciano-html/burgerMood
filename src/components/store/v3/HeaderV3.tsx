"use client";

import React, { useState } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/BurgerMoodEmblem";
import { Sheet } from "@/components/shared/Sheet";

interface HeaderV3Props {
  /** Palabras de la cinta. */
  marquee: string[];
  onOrder: () => void;
  onLookup: () => void;
}

const LINKS = [
  { href: "#carta", label: "Menú" },
  { href: "#info", label: "Info" },
];

export function HeaderV3({ marquee, onOrder, onLookup }: HeaderV3Props) {
  const [announce, setAnnounce] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const link = "inline-flex min-h-11 items-center text-sm font-medium hover:text-orange-deep";
  const half = (
    <ul className="flex shrink-0">
      {marquee.map((word, i) => (
        <li key={`${word}-${i}`} className="v3-display whitespace-nowrap px-5 text-lg tracking-[0.12em] text-ink">
          {word}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {announce && (
        <div className="franja-anuncio on-ink flex items-center justify-center gap-2 bg-ink pl-4 text-surface">
          <p className="flex-1 py-2 text-center text-xs font-bold uppercase tracking-wide">
            Premiada en el Burger Festival SF 2026
          </p>
          <button
            type="button"
            onClick={() => setAnnounce(false)}
            aria-label="Cerrar anuncio"
            className="flex h-11 w-11 shrink-0 items-center justify-center text-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <h1>
              <Wordmark className="text-2xl text-orange-deep" />
            </h1>
            <nav aria-label="Principal" className="hidden gap-6 md:flex">
              {LINKS.map((l) => (
                <a key={l.href} href={l.href} className={link}>
                  {l.label}
                </a>
              ))}
              <button type="button" onClick={onLookup} className={link}>
                Mis pedidos
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onOrder} className="mood-btn !min-h-11 px-6 text-sm uppercase">
              Pedir
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú"
              aria-haspopup="dialog"
              className="mood-icon-btn md:!hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>
      {/* El recorte evita que la cinta inclinada ensanche la página en el celular */}
      <div className="relative z-10 overflow-x-clip">
        <div aria-hidden="true" className="-my-1 rotate-1 scale-x-105 overflow-hidden bg-orange py-2.5">
          <div className="v3-marquee">
            {half}
            {half}
          </div>
        </div>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Burger Mood" closeLabel="Cerrar menú" className="v3-drawer">
        <nav aria-label="Menú del celular" className="flex flex-col px-4 py-2">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)} className="v3-display border-b border-line py-4 text-3xl">
              {l.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onLookup();
            }}
            className="v3-display py-4 text-left text-3xl"
          >
            Mis pedidos
          </button>
        </nav>
      </Sheet>
    </>
  );
}
