"use client";

import React from "react";
import Link from "next/link";
import { PANEL_VERSIONS } from "@/components/panel/versions";

/** Selector flotante para comparar los diseños. Se borra cuando quede uno. */
export function VersionSwitcher({ current }: { current: string }) {
  return (
    <div>
      <button
        type="button"
        popoverTarget="panel-versiones"
        aria-label={`Cambiar de diseño (estás en el ${current})`}
        className="fixed bottom-[4.5rem] left-2 z-40 flex h-11 w-11 items-center justify-center rounded-full border-2 border-surface bg-ink text-sm font-extrabold text-surface shadow-float lg:bottom-2 lg:left-2"
      >
        V{current}
      </button>
      <nav
        id="panel-versiones"
        popover="auto"
        aria-label="Versiones del panel"
        className="fixed inset-auto bottom-32 left-2 m-0 w-56 rounded-2xl border border-line-strong bg-surface p-1.5 text-ink shadow-sheet lg:bottom-16"
      >
        {PANEL_VERSIONS.map((v) => (
          <Link
            key={v.id}
            href={`/panel/${v.id}`}
            aria-current={v.id === current ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold hover:bg-sunken ${v.id === current ? "bg-orange-tint" : ""}`}
          >
            <span className="w-4">{v.id}</span>
            {v.name}
          </Link>
        ))}
        <Link href="/panel" className="flex min-h-11 items-center rounded-lg border-t border-line px-3 text-sm font-medium hover:bg-sunken">
          Ver las cinco
        </Link>
      </nav>
    </div>
  );
}
