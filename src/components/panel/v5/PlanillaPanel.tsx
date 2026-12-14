"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";
import { Wordmark } from "@/components/BurgerMoodEmblem";
import { StateChip } from "@/components/admin/status";
import { CloseCashButton, PosButton, SearchBox, StoreSwitch, Tools } from "@/components/panel/shared/controls";
import { byUrgency, openOrders, STAGE_ORDER, STAGES, stageOf, type Stage } from "@/components/panel/shared/flow";
import { Delivery, itemsText, Money, NotesFlag, StageChip, waitOf } from "@/components/panel/shared/OrderBits";
import { NextStep, OrderDetail } from "@/components/panel/shared/OrderDetail";
import { ClassicSection, PanelFrame } from "@/components/panel/shared/PanelFrame";
import { SECTION_LABELS, usePanel, type Panel } from "@/components/panel/shared/usePanel";
import { formatARS, formatTimeAR, minutesAgo } from "@/lib/format";
import type { AppStateSnapshot, Order } from "@/types/domain";

/** Versión 5 · Planilla: todo en filas, se ordena y se opera sin salir de la tabla. */
export function PlanillaPanel({ initialState }: { initialState: AppStateSnapshot }) {
  const panel = usePanel(initialState);
  const { section, sections, setSection } = panel;

  return (
    <PanelFrame panel={panel}>
      <div className="min-h-screen pb-20">
        <header className="border-b-2 border-ink bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <Wordmark className="text-lg text-orange-deep" />
              <nav aria-label="Secciones" className="flex flex-wrap">
                {sections.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-current={section === id ? "page" : undefined}
                    onClick={() => setSection(id)}
                    className={`min-h-11 px-3 text-sm font-bold ${section === id ? "bg-ink text-surface" : "hover:bg-sunken"}`}
                  >
                    {SECTION_LABELS[id]}
                  </button>
                ))}
              </nav>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StoreSwitch panel={panel} />
              <Tools panel={panel} />
            </div>
          </div>
        </header>

        {section === "orders" && <Sheet panel={panel} />}
        {section === "tables" && <TableSheet panel={panel} />}
        {section !== "orders" && section !== "tables" && (
          <main className="mx-auto max-w-[1180px] px-4 py-4">
            <ClassicSection panel={panel} />
          </main>
        )}
      </div>
    </PanelFrame>
  );
}

type SortKey = "urgency" | "time" | "name" | "total";

function Sheet({ panel }: { panel: Panel }) {
  const [filter, setFilter] = useState<Stage | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "urgency", asc: true });
  const [expanded, setExpanded] = useState<string | null>(null);
  const all = openOrders(panel.orders);
  const filtered = filter === "all" ? all : all.filter((o) => stageOf(o) === filter);
  const compare: Record<Exclude<SortKey, "urgency">, (a: Order, b: Order) => number> = {
    time: (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    name: (a, b) => a.customer_name.localeCompare(b.customer_name),
    total: (a, b) => a.total - b.total,
  };
  const base = sort.key === "urgency" ? byUrgency(filtered) : [...filtered].sort(compare[sort.key]);
  const list = sort.asc ? base : [...base].reverse();

  const header = (key: SortKey, label: string, className = "") => (
    <th scope="col" aria-sort={sort.key === key ? (sort.asc ? "ascending" : "descending") : "none"} className={`p-0 text-left ${className}`}>
      <button
        type="button"
        onClick={() => setSort({ key, asc: sort.key === key ? !sort.asc : true })}
        className="flex min-h-11 w-full items-center gap-1 px-2 text-xs font-extrabold uppercase"
      >
        {label}
        {sort.key === key && (sort.asc ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
      </button>
    </th>
  );
  const th = "px-2 text-left text-xs font-extrabold uppercase";

  return (
    <main className="px-3 py-3 lg:px-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <SearchBox panel={panel} className="min-w-0 flex-1 md:max-w-sm" />
        <PosButton panel={panel} />
        <CloseCashButton panel={panel} />
      </div>
      <div className="mb-2 flex gap-1 overflow-x-auto border-b border-line-strong">
        {(["all", ...STAGE_ORDER] as const).map((id) => {
          const n = id === "all" ? all.length : all.filter((o) => stageOf(o) === id).length;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              style={{ borderBottomColor: id === "all" ? "#1d1d1b" : STAGES[id].line, opacity: filter === id ? 1 : 0.6 }}
              className={`min-h-11 shrink-0 border-b-4 px-3 text-sm font-bold ${filter === id ? "" : "text-ink-soft"}`}
            >
              {id === "all" ? "Todos" : STAGES[id].short} <span className="tabular-nums">{n}</span>
            </button>
          );
        })}
      </div>

      <table className="block w-full text-sm lg:table lg:border-collapse">
        <thead className="hidden bg-sunken lg:table-header-group">
          <tr>
            {header("urgency", "Estado", "w-40")}
            {header("time", "Hora", "w-24")}
            {header("name", "Cliente")}
            <th scope="col" className={th}>Pedido</th>
            <th scope="col" className={th}>Entrega</th>
            {header("total", "Pago y total", "w-56")}
            <th scope="col" className={`${th} w-52`}>Próximo paso</th>
          </tr>
        </thead>
        <tbody className="block space-y-2 lg:table-row-group lg:space-y-0">
          {list.map((order) => {
            const wait = waitOf(order);
            const isOpen = expanded === order.id;
            const cell = "block px-2 py-1 lg:table-cell lg:py-2 lg:align-middle";
            return (
              <React.Fragment key={order.id}>
                <tr className={`block rounded-xl border border-line bg-surface p-1 lg:table-row lg:rounded-none lg:border-x-0 lg:border-t-0 lg:p-0 ${isOpen ? "bg-orange-tint" : "hover:bg-sunken"}`}>
                  <td className={cell}>
                    <StageChip stage={stageOf(order)} />
                  </td>
                  <td className={`${cell} whitespace-nowrap tabular-nums`}>
                    {formatTimeAR(order.created_at)} <span className={`text-xs ${wait.tone}`}>· {wait.label}</span>
                  </td>
                  <td className={cell}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? null : order.id)}
                      className="flex min-h-11 w-full items-center gap-2 text-left font-bold"
                    >
                      <ChevronDown className={`h-4 w-4 shrink-0 ${isOpen ? "rotate-180" : ""}`} />
                      <span>
                        {order.customer_name}
                        <span className="block font-mono text-xs text-orange-deep">{order.code}</span>
                      </span>
                    </button>
                  </td>
                  <td className={cell}>
                    <span className="line-clamp-2">{itemsText(order)}</span>
                    <NotesFlag order={order} />
                  </td>
                  <td className={cell}>
                    <Delivery order={order} />
                  </td>
                  <td className={cell}>{order.source !== "table" && <Money order={order} />}</td>
                  <td className={cell}>
                    <NextStep order={order} panel={panel} onNeedDetail={() => setExpanded(order.id)} className="w-full lg:w-auto" />
                  </td>
                </tr>
                {isOpen && (
                  <tr className="block lg:table-row">
                    <td colSpan={7} className="block border-b border-line bg-surface p-3 lg:table-cell">
                      <div className="max-w-2xl">
                        <OrderDetail order={order} panel={panel} />
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
      {list.length === 0 && <p className="py-10 text-center text-ink-soft">No hay pedidos en este filtro.</p>}
    </main>
  );
}

function TableSheet({ panel }: { panel: Panel }) {
  const { rows, open } = panel.tables;
  const cell = "px-2 py-2";
  return (
    <main className="px-3 py-3 lg:px-4">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-sunken">
          <tr className="text-left text-xs font-extrabold uppercase">
            <th scope="col" className={cell}>Mesa</th>
            <th scope="col" className={cell}>Estado</th>
            <th scope="col" className={`${cell} hidden sm:table-cell`}>Cuenta</th>
            <th scope="col" className={`${cell} hidden sm:table-cell`}>Abierta</th>
            <th scope="col" className={`${cell} text-right`}>Total</th>
            <th scope="col" className={cell}>
              <span className="sr-only">Acción</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.table.id} className="border-b border-line bg-surface">
              <td className={`${cell} font-extrabold`}>{row.table.name}</td>
              <td className={cell}>
                <StateChip state={row.state} />
                {row.detail && row.detail.pending_rounds > 0 && (
                  <StateChip state="kitchen">{row.detail.pending_rounds} en cocina</StateChip>
                )}
              </td>
              <td className={`${cell} hidden font-mono sm:table-cell`}>{row.session?.code ?? "—"}</td>
              <td className={`${cell} hidden sm:table-cell`}>{row.session ? minutesAgo(row.session.opened_at) : "—"}</td>
              <td className={`${cell} text-right font-extrabold tabular-nums`}>
                {row.session ? (row.detail ? formatARS(row.detail.total) : "…") : "—"}
              </td>
              <td className={`${cell} text-right`}>
                <button type="button" onClick={() => open(row)} className="mood-btn-2 !rounded-xl">
                  {row.session ? "Ver cuenta" : "Abrir"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
