"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { Check, ChevronDown, LayoutGrid, Smartphone } from "lucide-react";
import { PANEL_VERSIONS } from "@/components/panel/versions";
import { demoHome, type DemoVersion } from "@/lib/demo-version";

export type DemoCurrent = DemoVersion | `p${(typeof PANEL_VERSIONS)[number]["id"]}` | "mozo";

const VERSIONS: { id: DemoVersion; label: string }[] = [
  { id: "v1", label: "Portada gigante" },
  { id: "v2", label: "Menú con buscador" },
];

/**
 * Selector flotante para comparar las cartas online y los paneles de gestión. Los encabezados le hacen lugar con
 * `body:has(.demo-switch)` en `globals.css`. Se borra cuando quede una sola tienda.
 */
export function DemoSwitcher({ current }: { current: DemoCurrent }) {
  const panelRef = useRef<HTMLElement>(null);
  const currentLabel = PANEL_VERSIONS.find((p) => `p${p.id}` === current)?.tag ?? current.toUpperCase();
  const item = "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold hover:bg-sunken";

  return (
    <div className="demo-switch">
      <button
        type="button"
        popoverTarget="demo-versiones"
        aria-label={`Cambiar de versión (estás en ${currentLabel})`}
        title="Cambiar de versión: compará los diseños de la tienda y de los paneles"
        className={`fixed left-2 top-2 z-50 flex h-11 items-center gap-0.5 rounded-full border-2 border-surface bg-ink pl-2.5 pr-1.5 text-sm font-extrabold text-surface shadow-float transition-transform active:scale-95 motion-reduce:transition-none`}
      >
        {currentLabel}
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <nav
        ref={panelRef}
        id="demo-versiones"
        popover="auto"
        aria-label="Versiones de las demos"
        className={`fixed inset-auto left-2 top-[3.75rem] m-0 w-60 rounded-2xl border border-line-strong bg-surface p-1.5 text-ink shadow-sheet`}
      >
        <ul>
          <li>
            <p className="px-3 pb-1.5 pt-1 text-sm text-ink-soft">
              Versiones de prueba: elegí una para comparar cómo se ve cada diseño.
            </p>
          </li>
          <li className="border-t border-line pt-1">
            <p className="px-3 pb-0.5 pt-1 text-xs font-bold uppercase tracking-wide text-ink-muted">Cartas online</p>
          </li>
          {VERSIONS.map((version) => (
            <li key={version.id}>
              <Link
                href={demoHome(version.id)}
                onClick={() => panelRef.current?.hidePopover()}
                aria-current={version.id === current ? "page" : undefined}
                className={`${item} ${version.id === current ? "bg-orange-tint" : ""}`}
              >
                <span className="w-6 shrink-0">{version.id.toUpperCase()}</span>
                <span className="flex-1 font-medium">{version.label}</span>
                {version.id === current && <Check className="h-4 w-4 text-orange-deep" aria-hidden="true" />}
              </Link>
            </li>
          ))}
          <li className="mt-1 border-t border-line pt-1">
            <p className="px-3 pb-0.5 pt-1 text-xs font-bold uppercase tracking-wide text-ink-muted">Paneles de gestión</p>
            <ul>
              {PANEL_VERSIONS.map((panel) => (
                <li key={panel.id}>
                  <Link
                    href={panel.href}
                    onClick={() => panelRef.current?.hidePopover()}
                    aria-current={current === `p${panel.id}` ? "page" : undefined}
                    className={`${item} ${current === `p${panel.id}` ? "bg-orange-tint" : ""}`}
                  >
                    <span className="w-7 shrink-0">{panel.tag}</span>
                    <span className="flex-1 font-medium">{panel.name}</span>
                    {current === `p${panel.id}` && <Check className="h-4 w-4 text-orange-deep" aria-hidden="true" />}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/mozo"
                  onClick={() => panelRef.current?.hidePopover()}
                  aria-current={current === "mozo" ? "page" : undefined}
                  className={`${item} ${current === "mozo" ? "bg-orange-tint" : ""}`}
                >
                  <Smartphone className="h-4 w-6 shrink-0" aria-hidden="true" />
                  <span className="flex-1 font-medium">Mozo (celular)</span>
                  {current === "mozo" && <Check className="h-4 w-4 text-orange-deep" aria-hidden="true" />}
                </Link>
              </li>
            </ul>
          </li>
          <li className="mt-1 border-t border-line pt-1">
            <Link href="/" className={item}>
              <LayoutGrid className="h-4 w-6 shrink-0" aria-hidden="true" />
              <span className="font-medium">Menú de demos</span>
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
