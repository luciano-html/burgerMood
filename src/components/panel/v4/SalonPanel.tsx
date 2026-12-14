"use client";

import React, { useState } from "react";
import { Armchair, Bike, Plus, Store } from "lucide-react";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";
import { OrderDrawer } from "@/components/panel/shared/Drawer";
import { CloseCashButton, PosButton, SearchBox, StoreSwitch, Tools } from "@/components/panel/shared/controls";
import { openOrders, STAGE_ORDER, STAGES, stageOf } from "@/components/panel/shared/flow";
import { itemsText, Money, waitOf } from "@/components/panel/shared/OrderBits";
import { NextStep } from "@/components/panel/shared/OrderDetail";
import { ClassicSection, PanelFrame } from "@/components/panel/shared/PanelFrame";
import { usePanel, type Panel, type Section } from "@/components/panel/shared/usePanel";
import { formatARS, minutesAgo } from "@/lib/format";
import type { AppStateSnapshot, Order } from "@/types/domain";

type Zone = "salon" | "pickup" | "delivery";

/** Versión 4 · Salón: mesas, retiros y envíos como fichas de un mismo plano. */
export function SalonPanel({ initialState }: { initialState: AppStateSnapshot }) {
  const panel = usePanel(initialState);
  const { section, setSection, isWaiter } = panel;
  const onFloor = section === "orders" || section === "tables";
  const tabs: { id: Section; label: string }[] = isWaiter
    ? [{ id: "tables", label: "Salón" }]
    : [
        { id: "orders", label: "Salón" },
        { id: "menu", label: "Carta" },
        { id: "earnings", label: "Ganancias" },
        { id: "settings", label: "Configuración" },
      ];

  return (
    <PanelFrame panel={panel}>
      <div className="min-h-screen pb-20">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-2">
          <div className="flex flex-wrap items-center gap-3">
            <BurgerMoodEmblem className="h-9 w-9" />
            <nav aria-label="Secciones" className="flex gap-1 rounded-full bg-sunken p-1">
              {tabs.map((tab) => {
                const active = tab.label === "Salón" ? onFloor : section === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => setSection(tab.id)}
                    className={`min-h-11 rounded-full px-3 text-sm font-extrabold ${active ? "bg-orange text-ink" : "text-ink-soft"}`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StoreSwitch panel={panel} />
            <Tools panel={panel} />
          </div>
        </header>

        {onFloor ? (
          <Floor panel={panel} />
        ) : (
          <main className="mx-auto max-w-[1180px] px-4 py-4">
            <ClassicSection panel={panel} />
          </main>
        )}
      </div>
    </PanelFrame>
  );
}

function Floor({ panel }: { panel: Panel }) {
  const all = openOrders(panel.orders);
  const pickups = all.filter((o) => o.source !== "table" && o.fulfillment_type !== "delivery");
  const deliveries = all.filter((o) => o.fulfillment_type === "delivery");
  const rounds = all.filter((o) => o.source === "table");
  const [zone, setZone] = useState<Zone>("salon");
  const [openId, setOpenId] = useState<string | null>(null);

  const zones: { id: Zone; label: string; icon: typeof Bike; count: number }[] = [
    { id: "salon", label: "Mesas", icon: Armchair, count: panel.tables.active.length },
    { id: "pickup", label: "Retiro", icon: Store, count: pickups.length },
    { id: "delivery", label: "Delivery", icon: Bike, count: deliveries.length },
  ];
  const column = (id: Zone) => `${zone === id ? "" : "hidden"} lg:block`;
  const zoneLine: Record<Zone, string> = { salon: "#ff5a1f", pickup: "#0b8a6b", delivery: "#1f4c8f" };
  const heading = (id: Zone) => {
    const z = zones.find((x) => x.id === id)!;
    return (
      <h2 style={{ borderBottomColor: zoneLine[id] }} className="mb-3 hidden items-center gap-2 border-b-4 pb-1 text-base font-extrabold lg:flex">
        <z.icon className="h-5 w-5" />
        {z.label} <span className="tabular-nums text-ink-muted">{z.count}</span>
      </h2>
    );
  };

  return (
    <main className="px-4 py-3">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchBox panel={panel} className="min-w-0 flex-1 md:max-w-sm" />
        <PosButton panel={panel} short />
        <CloseCashButton panel={panel} />
        <ul aria-label="Referencias de color" className="ml-auto hidden flex-wrap gap-3 text-xs font-bold text-ink-soft xl:flex">
          {STAGE_ORDER.map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded-full ${STAGES[s].dot}`} />
              {STAGES[s].short}
            </li>
          ))}
        </ul>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-sunken p-1 lg:hidden">
        {zones.map((z) => (
          <button
            key={z.id}
            type="button"
            aria-pressed={zone === z.id}
            onClick={() => setZone(z.id)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-sm font-extrabold ${zone === z.id ? "bg-surface" : "text-ink-soft"}`}
          >
            <z.icon className="h-4 w-4" />
            {z.label} <span className="tabular-nums">{z.count}</span>
          </button>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1.3fr),minmax(0,1fr),minmax(0,1fr)] lg:items-start lg:gap-4">
        <section aria-label="Mesas" className={`${column("salon")} rounded-2xl lg:bg-sunken lg:p-3`}>
          {heading("salon")}
          <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            {panel.tables.rows.map((row) => (
              <li key={row.table.id}>
                <button
                  type="button"
                  onClick={() => panel.tables.open(row)}
                  className={`flex aspect-square w-full flex-col items-center justify-center gap-0.5 rounded-3xl p-2 text-center ${
                    row.state === "bill"
                      ? "bg-amber"
                      : row.state === "busy"
                        ? "bg-info-tint text-info"
                        : "border-2 border-dashed border-line-strong bg-surface text-ink-soft"
                  }`}
                >
                  <strong className="text-lg leading-tight">{row.table.name}</strong>
                  <span className="text-xs font-bold">{row.state === "bill" ? "Pidió cuenta" : row.state === "busy" ? "Ocupada" : "Libre"}</span>
                  {row.session ? (
                    <>
                      <span className="text-base font-extrabold tabular-nums">{row.detail ? formatARS(row.detail.total) : "…"}</span>
                      <span className="text-xs">{minutesAgo(row.session.opened_at)}</span>
                      {row.detail && row.detail.pending_rounds > 0 && (
                        <span className="text-xs font-extrabold">{row.detail.pending_rounds} en cocina</span>
                      )}
                    </>
                  ) : (
                    <Plus className="h-5 w-5" />
                  )}
                </button>
              </li>
            ))}
          </ul>
          {rounds.length > 0 && (
            <ul className="mt-3 space-y-2">
              {rounds.map((order) => (
                <li key={order.id}>
                  <Tile order={order} panel={panel} onOpen={() => setOpenId(order.id)} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {([
          ["pickup", pickups],
          ["delivery", deliveries],
        ] as const).map(([id, list]) => (
          <section key={id} aria-label={id === "pickup" ? "Retiro" : "Delivery"} className={`${column(id)} rounded-2xl lg:bg-sunken lg:p-3`}>
            {heading(id)}
            <ul className="grid grid-cols-2 gap-2 lg:grid-cols-1 2xl:grid-cols-2">
              {[...list]
                .sort((a, b) => STAGE_ORDER.indexOf(stageOf(a)) - STAGE_ORDER.indexOf(stageOf(b)))
                .map((order) => (
                  <li key={order.id}>
                    <Tile order={order} panel={panel} onOpen={() => setOpenId(order.id)} />
                  </li>
                ))}
              {list.length === 0 && <li className="col-span-full py-6 text-center text-sm text-ink-muted">Nada por acá.</li>}
            </ul>
          </section>
        ))}
      </div>

      <OrderDrawer order={all.find((o) => o.id === openId) ?? null} panel={panel} onClose={() => setOpenId(null)} />
    </main>
  );
}

function Tile({ order, panel, onOpen }: { order: Order; panel: Panel; onOpen: () => void }) {
  const stage = stageOf(order);
  const { tone, short, icon: Icon } = STAGES[stage];
  const wait = waitOf(order);
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <button type="button" onClick={onOpen} className="flex-1 text-left">
        <span className={`flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-extrabold ${tone}`}>
          <span className="flex items-center gap-1">
            <Icon className="h-3.5 w-3.5" />
            {short}
          </span>
          <span className="tabular-nums">{wait.label}</span>
        </span>
        <span className="block px-3 py-2">
          <strong className="block truncate">{order.customer_name}</strong>
          <span className="line-clamp-2 text-sm">{itemsText(order)}</span>
          <span className="block truncate text-xs text-ink-soft">
            {order.code}
            {order.fulfillment_type === "delivery" ? ` · ${order.delivery_zone_name ?? "sin zona"}` : ""}
          </span>
          {order.source !== "table" && <Money order={order} className="mt-1 flex-wrap text-sm" />}
        </span>
      </button>
      <div className="px-2 pb-2 empty:hidden">
        <NextStep order={order} panel={panel} onNeedDetail={onOpen} className="w-full !whitespace-normal !px-2" />
      </div>
    </article>
  );
}
