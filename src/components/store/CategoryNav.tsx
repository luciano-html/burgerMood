"use client";

import React, { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/BurgerMoodEmblem";
import { ThemeToggle } from "@/components/store/ThemeToggle";
import { useStuck } from "@/components/store/StuckWatermark";

export const sectionId = (groupId: string) => `seccion-${groupId}`;

/** Píldoras fijas: saltan a cada sección y marcan la que se está mirando. */
export function CategoryNav({ groups }: { groups: { id: string; title: string }[] }) {
  const [active, setActive] = useState(groups[0]?.id ?? "");
  const listRef = useRef<HTMLUListElement>(null);
  const { sentinelRef, stuck } = useStuck(0);
  const ids = groups.map((g) => g.id).join("|");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) setActive(visible.target.id.replace("seccion-", ""));
      },
      { rootMargin: "-90px 0px -65% 0px" }
    );
    ids.split("|").forEach((id) => {
      const el = document.getElementById(sectionId(id));
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);

  // Acompaña la píldora activa sin mover el scroll de la página
  useEffect(() => {
    const list = listRef.current;
    const pill = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !pill) return;
    list.scrollTo({ left: pill.offsetLeft - (list.clientWidth - pill.offsetWidth) / 2 });
  }, [active]);

  return (
    <>
    <div ref={sentinelRef} aria-hidden="true" className="h-px" />
    <nav aria-label="Categorías de la carta" className="sticky top-0 z-20 flex items-center bg-carta dark:bg-night">
      <ul
        ref={listRef}
        className="v1-wrap relative flex min-w-0 flex-1 gap-2 overflow-x-auto py-2.5 [scrollbar-width:none] lg:justify-center"
      >
        {groups.map((group) => (
          <li key={group.id} className="shrink-0">
            <a
              href={`#${sectionId(group.id)}`}
              aria-current={active === group.id ? "true" : undefined}
              onClick={() => setActive(group.id)}
              className="v1-pill inline-flex min-h-11 items-center rounded-full px-4 text-base font-bold transition-colors duration-150 motion-reduce:transition-none"
            >
              {group.title}
            </a>
          </li>
        ))}
      </ul>
      {/* Desde tablet. En celular el botón de tema está solo en la cabecera de la portada: acá les saca lugar a las píldoras */}
      <div className="hidden shrink-0 pl-2 pr-[var(--v1-gutter)] md:block lg:absolute lg:inset-y-0 lg:right-0 lg:flex lg:items-center">
        <ThemeToggle variant="inline" className="v1-pill" />
      </div>
      {/* Logotipo de la marca, opaco, dentro de la barra (no cae sobre la carta): aparece al quedar pegada.
          Solo en pantallas anchas, donde a los costados de las píldoras sobra lugar. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[84px] hidden items-center overflow-hidden xl:flex">
        <BrandLogo
          className={`block w-[150px] text-ink transition-[transform,opacity] duration-500 ease-out dark:text-white motion-reduce:transition-none ${
            stuck ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
          }`}
        />
      </div>
    </nav>
    </>
  );
}
