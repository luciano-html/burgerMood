"use client";

import React, { useEffect, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import type { MenuGroup } from "@/components/store/hooks/useStorefront";
import { shortDescription } from "@/components/store/ProductCard";
import { StuckWatermark, useStuck } from "@/components/store/StuckWatermark";
import { hasArt, ProductArt, ProductBadges } from "@/components/store/ProductVisuals";
import { formatARS } from "@/lib/format";
import { Reveal } from "@/components/store/shared/Reveal";
import type { Product } from "@/types/domain";

/** Búsqueda sin distinguir mayúsculas ni tildes. */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function filterGroups(groups: MenuGroup[], query: string): MenuGroup[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return groups;
  return groups
    .map((group) => ({
      ...group,
      products: group.products.filter((p) => {
        const haystack = fold(`${p.name} ${p.description}`);
        return words.every((w) => haystack.includes(w));
      }),
    }))
    .filter((group) => group.products.length > 0);
}

const sectionId = (id: string) => `v2-${id}`;

interface MenuV2Props {
  groups: MenuGroup[];
  allProducts: Product[];
  isOpen: boolean;
  onOpen: (product: Product) => void;
  /** «+»: agrega directo o abre el detalle si hay algo para elegir. */
  onPlus: (product: Product) => void;
}

export function MenuV2({ groups, allProducts, isOpen, onOpen, onPlus }: MenuV2Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(groups[0]?.id ?? "");
  const tabsRef = useRef<HTMLUListElement>(null);
  // El filtro queda pegado bajo el encabezado de 64px
  const { sentinelRef, stuck } = useStuck(64);
  const visible = filterGroups(groups, query);
  const ids = visible.map((g) => g.id).join("|");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id.replace("v2-", ""));
      },
      { rootMargin: "-140px 0px -60% 0px" }
    );
    ids.split("|").forEach((id) => {
      const el = document.getElementById(sectionId(id));
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);

  useEffect(() => {
    const list = tabsRef.current;
    const tab = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && tab) list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2 });
  }, [active]);

  return (
    <section id="menu" aria-label="Menú" className="min-w-0 scroll-mt-20 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-ink dark:text-surface">¿Qué vas a pedir?</h2>
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Buscar en el menú</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscá tu antojo…"
            className="mood-field !pl-10"
          />
        </label>
      </div>

      {visible.length > 0 && <div ref={sentinelRef} aria-hidden="true" className="mt-3 h-px" />}
      {visible.length > 0 && (
        <nav aria-label="Categorías" className="sticky top-16 z-20 -mx-4 bg-carta px-4 dark:bg-night py-2 lg:mx-0 lg:px-0">
          <ul ref={tabsRef} className="relative flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {visible.map((group) => (
              <li key={group.id} className="shrink-0">
                <a
                  href={`#${sectionId(group.id)}`}
                  aria-current={active === group.id ? "true" : undefined}
                  onClick={() => setActive(group.id)}
                  className={`inline-flex min-h-11 items-center rounded-xl border px-4 text-xs font-bold uppercase ${
                    active === group.id
                      ? "border-ink bg-ink text-surface dark:border-surface dark:bg-surface dark:text-ink"
                      : "border-line bg-white text-ink hover:bg-sunken dark:border-night-line dark:bg-transparent dark:text-surface dark:hover:bg-night-raised"
                  }`}
                >
                  {group.title}
                </a>
              </li>
            ))}
          </ul>
          {/* Marca de agua: escondida detrás del filtro; al quedar pegado baja y se queda a 4px de él */}
          <StuckWatermark
            stuck={stuck}
            position="left-1/2 top-full w-screen -translate-x-1/2"
            textClass="text-[clamp(2.25rem,6vw,3.75rem)] font-extrabold uppercase leading-[0.95] [font-family:var(--font-v2-display),var(--font-v2),sans-serif]"
          />
        </nav>
      )}

      {visible.length === 0 && (
        <div className="py-10 text-center text-ink-soft dark:text-night-soft">
          <p>No encontramos nada con «{query}».</p>
          <button type="button" onClick={() => setQuery("")} className="mood-link !text-ink dark:!text-orange">
            Ver todo el menú
          </button>
        </div>
      )}

      {visible.map((group) => (
        <section key={group.id} id={sectionId(group.id)} aria-labelledby={`${sectionId(group.id)}-t`} className="scroll-mt-32 pt-5">
          <Reveal className="flex items-baseline justify-between gap-3">
            <h3 id={`${sectionId(group.id)}-t`} className="text-lg font-extrabold uppercase text-ink dark:text-surface">
              {group.title}
            </h3>
            <p className="shrink-0 text-xs text-ink-muted dark:text-night-soft tabular-nums">
              {group.products.length} {group.products.length === 1 ? "opción" : "opciones"}
            </p>
          </Reveal>
          {group.note && <p className="text-sm text-ink-soft dark:text-night-soft">{group.note}</p>}
          <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:gap-4">
            {group.products.map((product, index) => (
              <Reveal as="li" key={product.id} delay={(index % 4) * 90}>
                <Card
                  product={product}
                  allProducts={allProducts}
                  isOpen={isOpen}
                  onOpen={() => onOpen(product)}
                  onPlus={() => onPlus(product)}
                />
              </Reveal>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

interface CardProps {
  product: Product;
  allProducts: Product[];
  isOpen: boolean;
  onOpen: () => void;
  onPlus: () => void;
}

function Card({ product, allProducts, isOpen, onOpen, onPlus }: CardProps) {
  const cheapest = [...product.variants].sort((a, b) => a.price - b.price)[0];
  const compare = cheapest.compareAtPrice && cheapest.compareAtPrice > cheapest.price ? cheapest.compareAtPrice : null;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white text-ink transition-colors hover:border-line-strong dark:border-transparent dark:bg-night-raised dark:text-surface dark:hover:bg-night-line">
      <div className="relative">
        {hasArt(product, allProducts) ? (
          <ProductArt
            product={product}
            allProducts={allProducts}
            className={`aspect-[4/3] w-full ${product.is_available ? "" : "opacity-60"}`}
          />
        ) : (
          <span className="flex aspect-[4/3] w-full items-center justify-center bg-surface">
            <BurgerMoodEmblem className="h-12 w-12" />
          </span>
        )}
        {compare && (
          <span className="absolute bottom-2 right-2 rounded-md bg-ink px-2 py-1 text-xs font-bold text-surface tabular-nums">
            -{Math.round((1 - cheapest.price / compare) * 100)}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h4 className="font-extrabold leading-tight">{product.name}</h4>
        <div className="flex flex-wrap gap-1.5 empty:hidden">
          <ProductBadges product={product} />
        </div>
        <p className="line-clamp-2 text-xs text-ink-soft dark:text-night-soft sm:line-clamp-3 sm:text-sm">{shortDescription(product)}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          {product.is_available ? (
            <p className="leading-tight tabular-nums">
              {compare && <span className="block text-xs text-ink-muted dark:text-night-soft line-through">{formatARS(compare)}</span>}
              {product.variants.length > 1 && <span className="block text-xs text-ink-muted dark:text-night-soft">desde</span>}
              <span className="font-extrabold">{formatARS(cheapest.price)}</span>
            </p>
          ) : (
            <p className="rounded-full bg-danger-tint px-2.5 py-1 text-xs font-bold text-danger">Agotado hoy</p>
          )}
          <button
            type="button"
            onClick={onPlus}
            disabled={!product.is_available || !isOpen}
            aria-label={`Agregar ${product.name}`}
            className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange text-ink hover:bg-orange-hover disabled:border disabled:border-dashed disabled:border-line-strong disabled:bg-sunken disabled:text-ink-muted dark:disabled:border-night-soft dark:disabled:bg-transparent dark:disabled:text-night-soft"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>
      {/* Toda la tarjeta abre el detalle; el «+» queda por encima */}
      <button type="button" onClick={onOpen} aria-haspopup="dialog" className="absolute inset-0 rounded-2xl">
        <span className="sr-only">Ver {product.name}</span>
      </button>
    </article>
  );
}
