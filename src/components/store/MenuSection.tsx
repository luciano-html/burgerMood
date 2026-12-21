import React from "react";
import { sectionId } from "@/components/store/CategoryNav";
import type { MenuGroup } from "@/components/store/hooks/useStorefront";
import { ProductCard } from "@/components/store/ProductCard";
import { PromoArc } from "@/components/store/PromoArc";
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
  const arc = group.id === "combos" && count >= 2;
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titulo`}
      className={`scroll-mt-16 ${arc ? "v1-promo mt-8 pt-12 md:pt-14" : "pt-10"}`}
    >
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <h2 id={`${id}-titulo`} className="poster text-[clamp(2.5rem,9vw,4rem)] leading-none text-ink dark:text-surface">
            {group.title}
          </h2>
          <p className="v1-count shrink-0 pb-1 text-sm font-bold tabular-nums text-ink-soft dark:text-night-soft">
            {count} {count === 1 ? "opción" : "opciones"}
          </p>
        </div>
        {/* Fila de rombos de la marca en lugar de la raya */}
        <span aria-hidden="true" className="v1-diamond-rule v1-rule mt-3" />
      </Reveal>
      {group.note && (
        <p data-float-avoid="" className="mt-3 flex w-fit items-center gap-2.5 text-base font-medium text-ink dark:text-surface">
          <span
            aria-hidden="true"
            className="v1-mask h-6 w-6 shrink-0"
            style={{ WebkitMaskImage: "url(/images/brand/burger-icon.svg)", maskImage: "url(/images/brand/burger-icon.svg)" }}
          />
          {group.note}
        </p>
      )}
      {arc ? (
        <PromoArc products={group.products} allProducts={allProducts} onOpen={onOpen} />
      ) : (
      <ul
        data-burger-cards=""
        className={`mt-4 grid gap-3 ${
          group.compact
            ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-6 min-[2200px]:grid-cols-7"
            : count <= 3
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" // pocas (Línea Premium): fichas grandes que llenan la fila
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5 min-[2200px]:grid-cols-6"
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
      )}
    </section>
  );
}
