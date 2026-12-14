import React from "react";
import { sectionId } from "@/components/store/CategoryNav";
import type { MenuGroup } from "@/components/store/hooks/useStorefront";
import { ProductCard } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/shared/Reveal";
import type { Product } from "@/types/domain";

interface MenuSectionProps {
  group: MenuGroup;
  number: number;
  allProducts: Product[];
  onOpen: (product: Product) => void;
}

export function MenuSection({ group, number, allProducts, onOpen }: MenuSectionProps) {
  const id = sectionId(group.id);
  const count = group.products.length;
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-16 pt-10">
      <Reveal className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1 border-b-2 border-ink pb-2 dark:border-surface">
        <h2 id={`${id}-titulo`} className="poster flex items-center gap-3 text-[2.5rem] leading-none text-ink dark:text-surface">
          <span aria-hidden="true" className="rounded-lg bg-orange px-2 py-1 text-base tabular-nums text-ink">
            {String(number).padStart(2, "0")}
          </span>
          {group.title}
        </h2>
        <p className="shrink-0 text-xs font-bold tabular-nums text-ink-muted dark:text-night-soft">
          {count} {count === 1 ? "opción" : "opciones"}
        </p>
      </Reveal>
      {group.note && <p className="mt-2 text-sm text-ink-soft dark:text-night-soft">{group.note}</p>}
      <ul
        className={`mt-4 grid gap-3 ${
          group.compact ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        }`}
      >
        {group.products.map((product, index) => (
          <Reveal as="li" key={product.id} delay={(index % 4) * 90}>
            <ProductCard
              product={product}
              allProducts={allProducts}
              compact={group.compact}
              eager={number === 1 && index === 0}
              onOpen={() => onOpen(product)}
            />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
