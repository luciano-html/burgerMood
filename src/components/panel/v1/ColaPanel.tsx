"use client";

import React, { useState } from "react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import { StateChip } from "@/components/admin/status";
import { OrderDrawer } from "@/components/panel/shared/Drawer";
import { CloseCashButton, PosButton, SearchBox, StoreSwitch, Tools } from "@/components/panel/shared/controls";
import { byUrgency, openOrders, STAGE_ORDER, STAGES, stageOf } from "@/components/panel/shared/flow";
import { Delivery, itemsText, Money, NotesFlag, waitOf } from "@/components/panel/shared/OrderBits";
import { NextStep, OrderDetail } from "@/components/panel/shared/OrderDetail";
import { ClassicSection, PanelFrame } from "@/components/panel/shared/PanelFrame";
import { SECTION_LABELS, usePanel, type Panel } from "@/components/panel/shared/usePanel";
import { formatARS, minutesAgo } from "@/lib/format";
import type { AppStateSnapshot, Order } from "@/types/domain";

/** Un color de divisor por sección. */
const SECTION_LINES = ["#ff5a1f", "#0b8a6b", "#1f4c8f", "#e0a100", "#45368f"];

/** Versión 1 · Cola de turno: una sola fila, ordenada por lo que más apura. */
export function ColaPanel({ initialState }: { initialState: AppStateSnapshot }) {
  const panel = usePanel(initialState);
  const { section, sections, setSection, tables, orders } = panel;

  return (
    <PanelFrame panel={panel}>
      <div className="min-h-screen pb-16">
        <header className="border-b border-line bg-surface lg:sticky lg:top-0 lg:z-30">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-2 px-4 py-2">
            <div className="flex items-center gap-3">
              <BurgerMoodEmblem className="h-9 w-9" />
              <StoreSwitch panel={panel} />
            </div>
            <Tools panel={panel} />
          </div>
          <nav aria-label="Secciones" className="mx-auto flex max-w-[1240px] gap-1 overflow-x-auto px-4">
            {sections.map((id, index) => (
              <button
                key={id}
                style={{ borderBottomColor: SECTION_LINES[index % SECTION_LINES.length], opacity: section === id ? 1 : 0.6 }}
                type="button"
                aria-current={section === id ? "page" : undefined}
                onClick={() => setSection(id)}
                className={`min-h-11 whitespace-nowrap border-b-[3px] px-3 text-sm font-extrabold ${section === id ? "text-ink" : "text-ink-soft"}`}
              >
                {SECTION_LABELS[id]}
                {id === "orders" && <span className="ml-1.5 tabular-nums">{orders.activeOrdersCount}</span>}
                {id === "tables" && <span className="ml-1.5 tabular-nums">{tables.active.length}</span>}
              </button>
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-[1240px] px-4 py-4">
          {section === "orders" && <Queue panel={panel} />}
          {section === "tables" && <TableList panel={panel} />}
          <ClassicSection panel={panel} />
        </main>
      </div>
    </PanelFrame>
  );
}

function Queue({ panel }: { panel: Panel }) {
  const list = byUrgency(openOrders(panel.orders));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const selected = list.find((o) => o.id === selectedId) ?? list[0];

  const pick = (order: Order) => {
    setSelectedId(order.id);
    if (!window.matchMedia("(min-width: 1024px)").matches) setDrawerId(order.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox panel={panel} className="min-w-0 flex-1" />
        <PosButton panel={panel} />
        <CloseCashButton panel={panel} />
      </div>
      <div className="lg:grid lg:grid-cols-[1fr,400px] lg:items-start lg:gap-5">
        <div className="space-y-5">
          {list.length === 0 && <p className="py-10 text-center text-ink-soft">No hay pedidos abiertos.</p>}
          {STAGE_ORDER.map((stage) => {
            const group = list.filter((o) => stageOf(o) === stage);
            if (group.length === 0) return null;
            return (
              <section key={stage} aria-label={STAGES[stage].label}>
                <h2 className="mb-2 flex items-center gap-2 text-base font-extrabold">
                  <span aria-hidden="true" className={`h-3 w-3 rounded-full ${STAGES[stage].dot}`} />
                  {STAGES[stage].label}
                  <span className="tabular-nums text-ink-muted">{group.length}</span>
                  {stage === "kitchen" && panel.orders.preparingPatties > 0 && (
                    <span className="ml-auto text-sm text-orange-deep tabular-nums">
                      {panel.orders.preparingPatties} medallones en plancha
                    </span>
                  )}
                </h2>
                <ul className="space-y-2">
                  {group.map((order) => {
                    const wait = waitOf(order);
                    const active = selected?.id === order.id;
                    return (
                      <li
                        key={order.id}
                        className={`grid grid-cols-[3.5rem,1fr] gap-x-3 gap-y-2 rounded-2xl border-2 bg-surface p-3 sm:grid-cols-[4rem,1fr,auto] sm:items-center ${
                          active ? "lg:border-orange-deep" : ""
                        } border-line`}
                      >
                        <p className={`text-center leading-none ${wait.tone}`}>
                          <span className="block text-2xl font-extrabold tabular-nums">{wait.minutes}</span>
                          <span className="text-xs">min</span>
                        </p>
                        <button type="button" onClick={() => pick(order)} className="min-h-11 min-w-0 text-left">
                          <span className="flex flex-wrap items-center gap-2">
                            {stage === "reply" && (
                              <span className="rounded bg-amber px-1.5 font-mono text-xs font-extrabold">
                                #{panel.orders.pendingQueueMap.get(order.id)}
                              </span>
                            )}
                            <strong className="text-base">{order.customer_name}</strong>
                            <span className="font-mono text-sm font-bold text-orange-deep">{order.code}</span>
                            <NotesFlag order={order} />
                          </span>
                          <span className="block truncate text-sm">{itemsText(order)}</span>
                          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                            <Delivery order={order} />
                            {order.source !== "table" && <Money order={order} />}
                          </span>
                        </button>
                        <NextStep
                          order={order}
                          panel={panel}
                          onNeedDetail={() => pick(order)}
                          className="col-span-2 sm:col-span-1"
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
        <aside className="sticky top-32 hidden max-h-[calc(100vh-9rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-4 lg:block">
          {selected ? <OrderDetail key={selected.id} order={selected} panel={panel} /> : <p className="text-ink-soft">Sin pedidos.</p>}
        </aside>
      </div>
      <OrderDrawer order={list.find((o) => o.id === drawerId) ?? null} panel={panel} onClose={() => setDrawerId(null)} />
    </div>
  );
}

function TableList({ panel }: { panel: Panel }) {
  const { rows, open } = panel.tables;
  const rank = { bill: 0, busy: 1, free: 2 };
  return (
    <ul className="mx-auto max-w-2xl space-y-2">
      {[...rows]
        .sort((a, b) => rank[a.state] - rank[b.state])
        .map((row) => (
          <li key={row.table.id}>
            <button
              type="button"
              onClick={() => open(row)}
              className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 bg-surface px-4 py-2 text-left ${
                row.state === "bill" ? "border-ink" : row.state === "busy" ? "border-info" : "border-dashed border-line-strong"
              }`}
            >
              <span className="w-20 shrink-0 text-lg font-extrabold">{row.table.name}</span>
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm text-ink-soft">
                <StateChip state={row.state} />
                {row.detail && row.detail.pending_rounds > 0 && (
                  <StateChip state="kitchen">{row.detail.pending_rounds} en cocina</StateChip>
                )}
                {row.session ? minutesAgo(row.session.opened_at) : row.table.capacity ? `para ${row.table.capacity}` : ""}
              </span>
              <strong className="shrink-0 text-lg tabular-nums">
                {row.session ? (row.detail ? formatARS(row.detail.total) : "…") : "Abrir"}
              </strong>
            </button>
          </li>
        ))}
    </ul>
  );
}
