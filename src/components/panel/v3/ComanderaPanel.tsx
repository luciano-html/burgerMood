"use client";

import React, { useState } from "react";
import { Plus, Printer } from "lucide-react";
import { Wordmark } from "@/components/BurgerMoodEmblem";
import { OrderDrawer } from "@/components/panel/shared/Drawer";
import { CloseCashButton, PosButton, SearchBox, StoreSwitch, Tools } from "@/components/panel/shared/controls";
import { openOrders, STAGES, stageOf, type Stage } from "@/components/panel/shared/flow";
import { Delivery, Money, waitOf } from "@/components/panel/shared/OrderBits";
import { NextStep } from "@/components/panel/shared/OrderDetail";
import { ClassicSection, PanelFrame } from "@/components/panel/shared/PanelFrame";
import { SECTION_LABELS, usePanel, type Panel } from "@/components/panel/shared/usePanel";
import { formatARS, minutesAgo } from "@/lib/format";
import type { AppStateSnapshot, Order } from "@/types/domain";

/** El recorrido de una comanda, de arriba hacia abajo. */
const RAILS: Stage[] = ["reply", "confirmed", "kitchen", "road", "ready", "done"];

/** Versión 3 · Comandera: cada pedido es una comanda colgada en el riel de su etapa. */
export function ComanderaPanel({ initialState }: { initialState: AppStateSnapshot }) {
  const panel = usePanel(initialState);
  const { section, sections, setSection } = panel;

  return (
    <PanelFrame panel={panel}>
      <div className="min-h-screen bg-sunken pb-24 lg:pb-8">
        <header className="on-ink bg-ink text-surface">
          <div className="demo-gap flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <Wordmark className="text-xl text-orange" />
            <nav aria-label="Secciones" className="order-3 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto">
              {sections.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-current={section === id ? "page" : undefined}
                  onClick={() => setSection(id)}
                  className={`min-h-11 whitespace-nowrap rounded-xl px-3 text-sm font-extrabold ${
                    section === id ? "bg-orange text-ink" : "text-surface/80"
                  }`}
                >
                  {SECTION_LABELS[id]}
                </button>
              ))}
            </nav>
            <div className="flex flex-wrap items-center gap-2 text-ink">
              <StoreSwitch panel={panel} compact />
              <Tools panel={panel} />
            </div>
          </div>
        </header>

        {section === "orders" && <Rails panel={panel} />}
        {section === "tables" && <TableRails panel={panel} />}
        {section !== "orders" && section !== "tables" && (
          <main className="mx-auto max-w-[1180px] px-4 py-4">
            <ClassicSection panel={panel} />
          </main>
        )}
      </div>
    </PanelFrame>
  );
}

function Rails({ panel }: { panel: Panel }) {
  const all = openOrders(panel.orders);
  const [mobileStage, setMobileStage] = useState<Stage>("reply");
  const [openId, setOpenId] = useState<string | null>(null);
  const inStage = (stage: Stage) => all.filter((o) => stageOf(o) === stage);

  return (
    <main className="px-4 py-3">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchBox panel={panel} className="min-w-0 flex-1 md:max-w-sm" />
        <PosButton panel={panel} />
        <CloseCashButton panel={panel} />
      </div>

      <div className="space-y-4">
        {RAILS.map((stage) => {
          const list = inStage(stage);
          const { label, icon: Icon } = STAGES[stage];
          return (
            <section key={stage} aria-label={label} className={`${mobileStage === stage ? "" : "hidden"} lg:block`}>
              <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider">
                <Icon className="h-4 w-4" />
                {label}
                <span className="rounded-full bg-ink px-2 text-surface tabular-nums">{list.length}</span>
                {stage === "kitchen" && panel.orders.preparingPatties > 0 && (
                  <span className="normal-case text-orange-deep">{panel.orders.preparingPatties} medallones</span>
                )}
              </h2>
              <div className="riel mt-2" style={{ borderTopColor: STAGES[stage].line }}>
                {list.length === 0 ? (
                  <p className="py-3 text-sm text-ink-muted">Sin pedidos en esta etapa.</p>
                ) : (
                  <ul className="grid gap-3 pt-1 sm:grid-cols-2 md:grid-cols-3 lg:flex lg:overflow-x-auto lg:pb-3">
                    {list.map((order) => (
                      <li key={order.id} className="lg:w-64 lg:shrink-0">
                        <Ticket order={order} panel={panel} onOpen={() => setOpenId(order.id)} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <nav aria-label="Etapas" className="fixed inset-x-0 bottom-0 z-30 flex overflow-x-auto border-t border-line bg-surface lg:hidden">
        {RAILS.map((stage) => {
          const { short, icon: Icon } = STAGES[stage];
          return (
            <button
              key={stage}
              type="button"
              aria-pressed={mobileStage === stage}
              onClick={() => setMobileStage(stage)}
              className={`flex min-h-16 min-w-[4.5rem] flex-1 flex-col items-center justify-center text-xs font-bold ${
                mobileStage === stage ? "bg-orange text-ink" : "text-ink-soft"
              }`}
            >
              <Icon className="h-5 w-5" />
              {short}
              <span className="tabular-nums">{inStage(stage).length}</span>
            </button>
          );
        })}
      </nav>

      <OrderDrawer order={all.find((o) => o.id === openId) ?? null} panel={panel} onClose={() => setOpenId(null)} />
    </main>
  );
}

function Ticket({ order, panel, onOpen }: { order: Order; panel: Panel; onOpen: () => void }) {
  const wait = waitOf(order);
  return (
    <article className="comanda flex h-full flex-col">
      {/* Toda la tarjeta abre el detalle (botón estirado detrás); la impresora es un botón aparte en la fila del nombre */}
      <div className="relative flex-1 px-3 pb-2 pt-2 font-mono text-sm text-black">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Ver el pedido ${order.code} de ${order.customer_name}`}
          className="absolute inset-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black"
        />
        <div className="pointer-events-none relative">
          <span className="flex items-baseline justify-between gap-2 border-b border-dashed border-black pb-1">
            <strong className="text-base">{order.code}</strong>
            <span className={`font-bold ${wait.tone}`}>{wait.label}</span>
          </span>
          <span className="flex items-center gap-2 py-0.5">
            <span className="min-w-0 flex-1">
              <strong className="block truncate">{order.customer_name}</strong>
              <span className="block text-xs">
                <Delivery order={order} />
              </span>
            </span>
            <button
              type="button"
              onClick={() => panel.setTicket(order)}
              aria-label={`Imprimir comanda de ${order.code}`}
              title="Imprimir comanda"
              className="pointer-events-auto -my-1.5 -mr-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-black hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
            >
              <Printer className="h-5 w-5" aria-hidden="true" />
            </button>
          </span>
          <span className="block border-t border-dashed border-black pt-1">
            {order.items.map((item, i) => (
              <span key={i} className="block">
                {item.quantity} × {item.name}
                {!item.combo_items?.length && item.patties > 0 ? ` ${item.variantLabel}` : ""}
                {item.comment.trim() && <span className="mt-0.5 block border-2 border-black px-1 text-xs font-bold">{item.comment.trim()}</span>}
              </span>
            ))}
          </span>
        </div>
      </div>
      <div className="space-y-2 border-t border-dashed border-black px-3 py-2">
        {order.source !== "table" && <Money order={order} className="w-full justify-between text-sm" />}
        <NextStep order={order} panel={panel} onNeedDetail={onOpen} className="w-full" />
      </div>
    </article>
  );
}

function TableRails({ panel }: { panel: Panel }) {
  const { rows, open } = panel.tables;
  const rails = [
    { state: "bill" as const, label: "Pidió la cuenta", line: "#ffc23d" },
    { state: "busy" as const, label: "Ocupadas", line: "#ff5426" },
    { state: "free" as const, label: "Libres", line: "#087a5e" },
  ];
  return (
    <main className="space-y-5 px-4 py-4">
      {rails.map((rail) => {
        const list = rows.filter((r) => r.state === rail.state);
        return (
          <section key={rail.state} aria-label={rail.label}>
            <h2 className="text-sm font-extrabold uppercase tracking-wider">
              {rail.label} <span className="rounded-full bg-ink px-2 text-surface tabular-nums">{list.length}</span>
            </h2>
            <ul style={{ borderTopColor: rail.line }} className="riel mt-2 grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4 lg:flex lg:flex-wrap">
              {list.map((row) => (
                <li key={row.table.id} className="lg:w-44">
                  <article className="comanda h-full">
                    <button type="button" onClick={() => open(row)} className="min-h-24 w-full px-3 py-2 text-left font-mono text-black">
                      <strong className="block border-b border-dashed border-black pb-1 text-base">{row.table.name}</strong>
                      {row.session ? (
                        <>
                          <span className="block text-xs">{minutesAgo(row.session.opened_at)}</span>
                          <strong className="block text-lg">{row.detail ? formatARS(row.detail.total) : "…"}</strong>
                          {row.detail && row.detail.pending_rounds > 0 && (
                            <span className="block text-xs font-bold">{row.detail.pending_rounds} EN COCINA</span>
                          )}
                        </>
                      ) : (
                        <span className="mt-2 flex items-center gap-1 text-sm">
                          <Plus className="h-4 w-4" /> Abrir
                        </span>
                      )}
                    </button>
                  </article>
                </li>
              ))}
              {list.length === 0 && <li className="py-3 text-sm text-ink-muted">Ninguna mesa.</li>}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
