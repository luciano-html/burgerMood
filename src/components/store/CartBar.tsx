import React from "react";
import { ArrowRight } from "lucide-react";
import { formatARS } from "@/lib/format";

export function CartBar({ count, total, onOpen }: { count: number; total: number; onOpen: () => void }) {
  if (count === 0) return null;
  return (
    <div className="mood-cart-bar fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        className="mx-auto flex min-h-16 w-full max-w-md items-center justify-between gap-3 rounded-2xl border border-line bg-paper py-2 pl-4 pr-2 text-left text-ink shadow-float"
      >
        <span className="flex min-w-0 flex-col">
          <span className="poster text-lg">Ver mi pedido</span>
          <span key={count} className="mood-pop self-start text-sm text-ink-muted tabular-nums">
            {count} {count === 1 ? "producto" : "productos"}
          </span>
        </span>
        <span className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-orange px-4 font-extrabold tabular-nums">
          {formatARS(total)}
          <ArrowRight className="h-4 w-4" />
        </span>
      </button>
    </div>
  );
}
