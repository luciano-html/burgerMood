"use client";

import React, { useState } from "react";
import { Check, Plus } from "lucide-react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import type { MenuGroup } from "@/components/store/hooks/useStorefront";
import { shortDescription } from "@/components/store/ProductCard";
import { hasArt, ProductArt, ProductBadges } from "@/components/store/ProductVisuals";
import { Reveal } from "@/components/store/v3/Reveal";
import { formatARS } from "@/lib/format";
import type { Product } from "@/types/domain";

const rowId = (id: string) => `v3-${id}`;

interface MenuV3Props {
  groups: MenuGroup[];
  featured: Product[];
  allProducts: Product[];
  /** Ids de productos que ya están en el carrito. */
  inCart: Set<string>;
  isOpen: boolean;
  onOpen: (product: Product) => void;
  onPlus: (product: Product) => void;
}

/** Destacados a la vista y el resto en filas que se despliegan. */
export function MenuV3({ groups, featured, allProducts, inCart, isOpen, onOpen, onPlus }: MenuV3Props) {
  const [open, setOpen] = useState<string[]>(() => (groups[0] ? [groups[0].id] : []));

  const toggle = (id: string) => setOpen((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  /** El chip abre su fila y baja hasta ella. */
  const jump = (id: string) => {
    setOpen((prev) => (prev.includes(id) ? prev : [...prev, id]));
    document.getElementById(rowId(id))?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const card = (product: Product) => (
    <Dish
      product={product}
      allProducts={allProducts}
      added={inCart.has(product.id)}
      isOpen={isOpen}
      onOpen={() => onOpen(product)}
      onPlus={() => onPlus(product)}
    />
  );

  const chip =
    "inline-flex min-h-11 shrink-0 items-center rounded-full border border-line-strong bg-surface px-4 text-xs font-bold uppercase transition-[background-color,transform] duration-150 hover:bg-orange active:scale-[0.97]";

  return (
    <section id="carta" aria-labelledby="carta-titulo" className="scroll-mt-16 bg-carta py-16 dark:bg-paper">
      <div className="mx-auto max-w-[1120px] px-4">
        <Reveal>
          <h2 id="carta-titulo" className="v3-display text-6xl">
            Nuestras
            <br />
            burgers.
          </h2>
        </Reveal>

        <div className="sticky top-16 z-20 -mx-4 mt-4 flex gap-2 overflow-x-auto border-b border-line-strong/30 bg-carta px-4 py-2 dark:bg-paper [scrollbar-width:none] sm:flex-wrap">
          {groups.map((group) => (
            <button key={group.id} type="button" onClick={() => jump(group.id)} className={chip}>
              {group.title}
            </button>
          ))}
        </div>

        {featured.length > 0 && (
          <>
            <h3 className="mt-8 text-xs font-bold uppercase tracking-wider text-ink-muted">Destacados</h3>
            <ul className="mt-2 grid gap-3 sm:grid-cols-3">
              {featured.map((product, i) => (
                <Reveal as="li" key={product.id} delay={i * 90}>
                  {card(product)}
                </Reveal>
              ))}
            </ul>
          </>
        )}

        <div className="mt-8 border-t border-line">
          {groups.map((group) => {
            const expanded = open.includes(group.id);
            return (
              <div key={group.id} id={rowId(group.id)} className="scroll-mt-32 border-b border-line">
                <h3>
                  <button
                    type="button"
                    onClick={() => toggle(group.id)}
                    aria-expanded={expanded}
                    aria-controls={`${rowId(group.id)}-p`}
                    className="flex w-full items-center gap-3 py-5 text-left transition-colors hover:bg-sunken"
                  >
                    <span
                      aria-hidden="true"
                      className={`v3-toggle relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        expanded ? "border-orange bg-orange text-ink" : "border-line-strong"
                      }`}
                    >
                      <span />
                      <span />
                    </span>
                    <span className="v3-display flex-1 text-4xl">{group.title}</span>
                  </button>
                </h3>
                <div id={`${rowId(group.id)}-p`} className={`v3-panel ${expanded ? "is-open" : ""}`} inert={!expanded}>
                  <div>
                    {group.note && <p className="pb-3 text-sm text-ink-soft">{group.note}</p>}
                    <ul className="grid gap-3 pb-6 pt-1 sm:grid-cols-2 lg:grid-cols-3">
                      {group.products.map((product) => (
                        <li key={product.id}>{card(product)}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface DishProps {
  product: Product;
  allProducts: Product[];
  added: boolean;
  isOpen: boolean;
  onOpen: () => void;
  onPlus: () => void;
}

function Dish({ product, allProducts, added, isOpen, onOpen, onPlus }: DishProps) {
  const lowest = Math.min(...product.variants.map((v) => v.price));
  return (
    <article className="v3-dish relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white dark:bg-surface">
      {hasArt(product, allProducts) ? (
        <ProductArt
          product={product}
          allProducts={allProducts}
          className={`aspect-[4/3] w-full !bg-surface dark:!bg-sunken ${product.is_available ? "" : "opacity-50"}`}
        />
      ) : (
        <span className="flex aspect-[4/3] w-full items-center justify-center bg-surface dark:bg-sunken">
          <BurgerMoodEmblem className="h-14 w-14" />
        </span>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h4 className="v3-display text-3xl">{product.name}</h4>
        <div className="flex flex-wrap gap-1.5 empty:hidden">
          <ProductBadges product={product} />
        </div>
        <p className="line-clamp-3 text-sm text-ink-soft">{shortDescription(product)}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          {product.is_available ? (
            <p className="v3-display text-2xl tabular-nums">
              {product.variants.length > 1 && <span className="mr-1 font-sans text-xs normal-case text-ink-muted">desde</span>}
              {formatARS(lowest)}
            </p>
          ) : (
            <p className="text-sm font-bold text-danger">Agotado hoy</p>
          )}
          <button
            type="button"
            onClick={onPlus}
            disabled={!product.is_available || !isOpen}
            aria-label={`Agregar ${product.name}`}
            className={`v3-add relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:border disabled:border-dashed disabled:border-line-strong disabled:bg-sunken disabled:text-ink-muted ${
              added ? "v3-add-done bg-ink text-surface" : "bg-orange text-ink hover:bg-orange-hover"
            }`}
          >
            {added ? <Check key="ok" className="h-5 w-5" /> : <Plus key="mas" className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {/* Toda la ficha abre el detalle; el botón de agregar queda por encima */}
      <button type="button" onClick={onOpen} aria-haspopup="dialog" className="absolute inset-0 rounded-2xl">
        <span className="sr-only">Ver {product.name}</span>
      </button>
    </article>
  );
}
