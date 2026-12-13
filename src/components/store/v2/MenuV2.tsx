"use client";

import React, { useEffect, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import type { MenuGroup } from "@/components/store/hooks/useStorefront";
import { shortDescription } from "@/components/store/ProductCard";
import { hasArt, ProductArt, ProductBadges } from "@/components/store/ProductVisuals";
import { formatARS } from "@/lib/format";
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
        <h2 className="text-2xl font-extrabold">¿Qué vas a pedir?</h2>
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Buscar en el menú</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscá tu antojo…"
            className="mood-field !pl-10"
          />
        </label>
      </div>

      {visible.length > 0 && (
        <nav aria-label="Categorías" className="sticky top-16 z-20 -mx-4 mt-3 bg-paper px-4 py-2 lg:mx-0 lg:px-0">
          <ul ref={tabsRef} className="relative flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {visible.map((group) => (
              <li key={group.id} className="shrink-0">
                <a
                  href={`#${sectionId(group.id)}`}
                  aria-current={active === group.id ? "true" : undefined}
                  onClick={() => setActive(group.id)}
                  className={`inline-flex min-h-11 items-center rounded-xl border px-4 text-xs font-bold uppercase ${
                    active === group.id ? "border-ink bg-ink text-surface" : "border-line bg-surface hover:bg-sunken"
                  }`}
                >
                  {group.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {visible.length === 0 && (
        <div className="py-10 text-center text-ink-soft">
          <p>No encontramos nada con «{query}».</p>
          <button type="button" onClick={() => setQuery("")} className="mood-link">
            Ver todo el menú
          </button>
        </div>
      )}

      {visible.map((group) => (
        <section key={group.id} id={sectionId(group.id)} aria-labelledby={`${sectionId(group.id)}-t`} className="scroll-mt-32 pt-5">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id={`${sectionId(group.id)}-t`} className="text-lg font-extrabold uppercase">
              {group.title}
            </h3>
            <p className="shrink-0 text-xs text-ink-muted tabular-nums">
              {group.products.length} {group.products.length === 1 ? "opción" : "opciones"}
            </p>
          </div>
          {group.note && <p className="text-sm text-ink-soft">{group.note}</p>}
          <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:gap-4">
            {group.products.map((product) => (
              <li key={product.id}>
                <Card
                  product={product}
                  allProducts={allProducts}
                  isOpen={isOpen}
                  onOpen={() => onOpen(product)}
                  onPlus={() => onPlus(product)}
                />
              </li>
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
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-line-strong">
      <div className="relative">
        {hasArt(product, allProducts) ? (
          <ProductArt
            product={product}
            allProducts={allProducts}
            className={`aspect-[4/3] w-full !bg-sunken ${product.is_available ? "" : "opacity-60"}`}
          />
        ) : (
          <span className="flex aspect-[4/3] w-full items-center justify-center bg-sunken">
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
        <p className="line-clamp-2 text-xs text-ink-soft sm:line-clamp-3 sm:text-sm">{shortDescription(product)}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          {product.is_available ? (
            <p className="leading-tight tabular-nums">
              {compare && <span className="block text-xs text-ink-muted line-through">{formatARS(compare)}</span>}
              {product.variants.length > 1 && <span className="block text-xs text-ink-muted">desde</span>}
              <span className="font-extrabold">{formatARS(cheapest.price)}</span>
            </p>
          ) : (
            <p className="text-xs font-bold text-danger">Agotado hoy</p>
          )}
          <button
            type="button"
            onClick={onPlus}
            disabled={!product.is_available || !isOpen}
            aria-label={`Agregar ${product.name}`}
            className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange text-ink hover:bg-orange-hover disabled:border disabled:border-dashed disabled:border-line-strong disabled:bg-sunken disabled:text-ink-muted"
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
