"use client";

import React, { useEffect, useState } from "react";
import { Armchair, ClipboardList, Settings, TrendingUp, UtensilsCrossed } from "lucide-react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import { StateChip } from "@/components/admin/status";
import { OrderDrawer } from "@/components/panel/shared/Drawer";
import { CloseCashButton, PosButton, SearchBox, StoreSwitch, Tools } from "@/components/panel/shared/controls";
import { getFlow, openOrders, STAGE_ORDER, STAGES, stageOf, type Stage } from "@/components/panel/shared/flow";
import { Delivery, itemsText, waitOf } from "@/components/panel/shared/OrderBits";
import { OrderDetail } from "@/components/panel/shared/OrderDetail";
import { ClassicSection, PanelFrame } from "@/components/panel/shared/PanelFrame";
import { SECTION_LABELS, usePanel, type Panel, type Section } from "@/components/panel/shared/usePanel";
import { formatARS, minutesAgo } from "@/lib/format";
import type { AppStateSnapshot } from "@/types/domain";

const ICONS: Record<Section, typeof ClipboardList> = {
  orders: ClipboardList,
  tables: Armchair,
  menu: UtensilsCrossed,
  earnings: TrendingUp,
  settings: Settings,
};

/** Versión 2 · Bandeja: lista a la izquierda, pedido completo a la derecha, con teclado. */
export function BandejaPanel({ initialState }: { initialState: AppStateSnapshot }) {
  const panel = usePanel(initialState);
  const { section, sections, setSection, orders, tables } = panel;
  const count = (id: Section) => (id === "orders" ? orders.activeOrdersCount : id === "tables" ? tables.active.length : 0);

  return (
    <PanelFrame panel={panel}>
      <div className="min-h-screen pb-20 lg:pb-0 lg:pl-24">
        <nav
          aria-label="Secciones"
          className="demo-gap-side fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-ink text-surface lg:inset-y-0 lg:right-auto lg:w-24 lg:flex-col lg:justify-start lg:gap-1 lg:border-0 lg:py-3"
        >
          <BurgerMoodEmblem className="mx-auto mb-3 hidden h-10 w-10 lg:block" />
          {sections.map((id) => {
            const Icon = ICONS[id];
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setSection(id)}
                className={`on-ink flex min-h-16 flex-1 flex-col items-center justify-center gap-1 px-1 text-xs font-bold lg:flex-none ${
                  active ? "bg-orange text-ink" : "text-surface/80 hover:text-surface"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{SECTION_LABELS[id]}</span>
                {count(id) > 0 && <span className="tabular-nums">{count(id)}</span>}
              </button>
            );
          })}
        </nav>

        <header className="demo-gap flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <StoreSwitch panel={panel} />
            <PosButton panel={panel} short />
            <CloseCashButton panel={panel} />
          </div>
          <Tools panel={panel} />
        </header>

        {section === "orders" && <Inbox panel={panel} />}
        {section === "tables" && <TableInbox panel={panel} />}
        {section !== "orders" && section !== "tables" && (
          <main className="mx-auto max-w-[1100px] px-4 py-4">
            <ClassicSection panel={panel} />
          </main>
        )}
      </div>
    </PanelFrame>
  );
}

function Inbox({ panel }: { panel: Panel }) {
  const [filter, setFilter] = useState<Stage | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const all = openOrders(panel.orders);
  const list = filter === "all" ? all : all.filter((o) => stageOf(o) === filter);
  const selected = list.find((o) => o.id === selectedId) ?? list[0];

  // ↑ ↓ o J K para recorrer, Enter para el próximo paso, P para la comanda
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(target.tagName) || document.querySelector("dialog[open]")) return;
      if (event.ctrlKey || event.metaKey || event.altKey || !selected) return;
      const index = list.findIndex((o) => o.id === selected.id);
      const key = event.key.toLowerCase();
      if (key === "arrowdown" || key === "j") {
        event.preventDefault();
        setSelectedId(list[Math.min(list.length - 1, index + 1)]?.id ?? null);
      } else if (key === "arrowup" || key === "k") {
        event.preventDefault();
        setSelectedId(list[Math.max(0, index - 1)]?.id ?? null);
      } else if (key === "enter" && target.tagName !== "BUTTON" && target.tagName !== "A") {
        getFlow(selected, panel.orders, panel.isWaiter).next?.run();
      } else if (key === "p") {
        panel.setTicket(selected);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const chip = (id: Stage | "all", label: string, n: number) => (
    <button
      key={id}
      type="button"
      aria-pressed={filter === id}
      onClick={() => setFilter(id)}
      className={`min-h-11 shrink-0 rounded-full border-2 px-3 text-sm font-bold ${
        filter === id ? "border-ink bg-ink text-surface" : "border-line bg-surface"
      }`}
    >
      {label} <span className="tabular-nums">{n}</span>
    </button>
  );

  return (
    <main className="lg:grid lg:h-[calc(100vh-61px)] lg:grid-cols-[380px,1fr]">
      <div className="flex min-h-0 flex-col border-line lg:border-r">
        <div className="space-y-2 border-b border-line p-3">
          <SearchBox panel={panel} />
          <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {chip("all", "Todos", all.length)}
            {STAGE_ORDER.map((s) => {
              const n = all.filter((o) => stageOf(o) === s).length;
              return n > 0 || filter === s ? chip(s, STAGES[s].short, n) : null;
            })}
          </div>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
          {list.length === 0 && <li className="p-6 text-center text-ink-soft">Nada en esta bandeja.</li>}
          {list.map((order) => {
            const stage = stageOf(order);
            const wait = waitOf(order);
            const active = selected?.id === order.id;
            return (
              <li key={order.id}>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => {
                    setSelectedId(order.id);
                    if (!window.matchMedia("(min-width: 1024px)").matches) setDrawerId(order.id);
                  }}
                  className={`flex w-full gap-3 px-3 py-2.5 text-left ${active ? "lg:bg-orange-tint" : "hover:bg-sunken"}`}
                >
                  <span aria-hidden="true" className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${STAGES[stage].dot}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <strong className="truncate">{order.customer_name}</strong>
                      <span className={`shrink-0 text-xs tabular-nums ${wait.tone}`}>{wait.label}</span>
                    </span>
                    <span className="block truncate text-sm">{itemsText(order)}</span>
                    <span className="flex items-center justify-between gap-2 text-sm text-ink-soft">
                      <span className="truncate">
                        {STAGES[stage].short} · <Delivery order={order} />
                      </span>
                      {order.source !== "table" && <strong className="shrink-0 tabular-nums text-ink">{formatARS(order.total)}</strong>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <section aria-label="Pedido elegido" className="hidden min-h-0 overflow-y-auto p-6 lg:block">
        {selected ? (
          <div className="mx-auto max-w-2xl">
            <OrderDetail key={selected.id} order={selected} panel={panel} />
            <p className="mt-6 text-sm text-ink-soft">
              Atajos: <kbd className="rounded border border-line-strong px-1.5 font-mono">↑</kbd>{" "}
              <kbd className="rounded border border-line-strong px-1.5 font-mono">↓</kbd> cambiar de pedido
              {(() => {
                const next = getFlow(selected, panel.orders, panel.isWaiter).next;
                return next ? (
                  <>
                    {" · "}
                    <kbd className="rounded border border-line-strong px-1.5 font-mono">Enter</kbd> {next.label}
                  </>
                ) : null;
              })()}
              {" · "}
              <kbd className="rounded border border-line-strong px-1.5 font-mono">P</kbd> imprimir comanda
            </p>
          </div>
        ) : (
          <p className="pt-10 text-center text-ink-soft">Elegí un pedido de la lista.</p>
        )}
      </section>
      <OrderDrawer order={all.find((o) => o.id === drawerId) ?? null} panel={panel} onClose={() => setDrawerId(null)} />
    </main>
  );
}

function TableInbox({ panel }: { panel: Panel }) {
  const { areas, rows, open } = panel.tables;
  return (
    <main className="mx-auto max-w-3xl px-4 py-4">
      {areas.map(([area, list]) => (
        <section key={area} className="mb-5">
          <h2 className="mb-1 text-base font-extrabold">{area}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {list.map((table) => {
              const row = rows.find((r) => r.table.id === table.id)!;
              return (
                <li key={table.id}>
                  <button type="button" onClick={() => open(row)} className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left hover:bg-sunken">
                    <span className="w-24 shrink-0 font-extrabold">{table.name}</span>
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm text-ink-soft">
                      <StateChip state={row.state} />
                      {row.detail && row.detail.pending_rounds > 0 && <StateChip state="kitchen">{row.detail.pending_rounds} en cocina</StateChip>}
                      {row.session && <span>{minutesAgo(row.session.opened_at)}</span>}
                    </span>
                    <strong className="shrink-0 tabular-nums">{row.session ? (row.detail ? formatARS(row.detail.total) : "…") : "Abrir"}</strong>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
