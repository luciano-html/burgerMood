"use client";

import React, { useEffect, useRef, useState } from "react";

export const sectionId = (groupId: string) => `seccion-${groupId}`;

/** Píldoras fijas: saltan a cada sección y marcan la que se está mirando. */
export function CategoryNav({ groups }: { groups: { id: string; title: string }[] }) {
  const [active, setActive] = useState(groups[0]?.id ?? "");
  const listRef = useRef<HTMLUListElement>(null);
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
    <nav aria-label="Categorías de la carta" className="sticky top-0 z-20 border-b border-night-line bg-night">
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
              className={`poster inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${
                active === group.id ? "border-surface bg-surface text-ink" : "border-night-line text-surface hover:bg-night-raised"
              }`}
            >
              {group.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
