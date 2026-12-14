"use client";

import React, { useEffect, useRef, useState } from "react";
import { StuckWatermark, useStuck } from "@/components/store/StuckWatermark";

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
    <nav aria-label="Categorías de la carta" className="sticky top-0 z-20 border-b border-line-strong/30 bg-carta dark:border-night-line dark:bg-night">
      <ul
        ref={listRef}
        className="relative mx-auto flex max-w-[1120px] gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] lg:justify-center"
      >
        {groups.map((group) => (
          <li key={group.id} className="shrink-0">
            <a
              href={`#${sectionId(group.id)}`}
              aria-current={active === group.id ? "true" : undefined}
              onClick={() => setActive(group.id)}
              className={`poster inline-flex min-h-11 items-center rounded-full border px-4 text-base ${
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
      <StuckWatermark stuck={stuck} position="inset-x-0 top-[calc(100%+1px)]" />
    </nav>
    </>
  );
}
