import React from "react";
import { formatARS } from "@/lib/format";
import type { Order } from "@/types/domain";

interface BillLine {
  label: string;
  quantity: number;
  amount: number;
}

/** Cuenta consolidada: junta lo mismo de todas las rondas no anuladas (para mostrar o cobrar). */
export function consolidateRounds(rounds: Order[]): BillLine[] {
  const map = new Map<string, BillLine>();
  for (const round of rounds) {
    if (round.status === "cancelled") continue;
    for (const item of round.items) {
      const sized = item.patties > 0 && !item.combo_items?.length ? ` (${item.variantLabel})` : "";
      const label = `${item.name}${sized}`;
      const key = `${label}|${item.unitPrice}`;
      const prev = map.get(key);
      if (prev) {
        prev.quantity += item.quantity;
        prev.amount += item.unitPrice * item.quantity;
      } else {
        map.set(key, { label, quantity: item.quantity, amount: item.unitPrice * item.quantity });
      }
    }
  }
  return [...map.values()];
}

export function BillList({ rounds, total }: { rounds: Order[]; total: number }) {
  const lines = consolidateRounds(rounds);
  return (
    <div>
      <ul className="divide-y divide-line">
        {lines.map((line) => (
          <li key={`${line.label}-${line.amount}`} className="flex justify-between gap-3 py-2 text-base tabular-nums">
            <span>
              <span className="font-bold">{line.quantity}×</span> {line.label}
            </span>
            <span className="shrink-0 font-semibold">{formatARS(line.amount)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex items-baseline justify-between border-t-2 border-ink pt-2 text-lg font-extrabold">
        Total <span className="text-2xl tabular-nums">{formatARS(total)}</span>
      </p>
    </div>
  );
}
