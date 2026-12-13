"use client";

import React from "react";
import { formatTimeAR } from "@/lib/format";
import { useStoreOpen } from "@/lib/use-store-open";
import type { StoreSettings } from "@/types/domain";

/** «Abierto · hasta las 23:30». Con horario manual no hay hora que prometer. */
export function StatusPill({ settings }: { settings: StoreSettings }) {
  const { open, nextChangeAt } = useStoreOpen(settings);
  const time = nextChangeAt ? formatTimeAR(nextChangeAt) : "";
  return (
    <p className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-surface px-3 text-xs font-bold tabular-nums">
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${open ? "bg-orange" : "bg-danger"}`} />
      {open ? "Abierto" : "Cerrado"}
      {time && <span className="font-medium text-ink-muted">{open ? `hasta las ${time}` : `abre ${time}`}</span>}
    </p>
  );
}
