import React from "react";
import { ShoppingBag } from "lucide-react";
import { formatARS } from "@/lib/format";

/** Botón flotante del carrito. Lo usan las versiones 2 y 3; va dentro de un ámbito `.tienda-comun`. */
export function CartButton({ count, total, onOpen }: { count: number; total: number; onOpen: () => void }) {
  if (count === 0) return null;
  return (
    <div className="mood-cart-bar fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      {/* La `key` lo remonta para que salte cada vez que cambia la cantidad */}
      <button
        key={count}
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        className="mood-btn tc-pop mx-auto flex min-h-14 w-full max-w-lg justify-center gap-3 shadow-float"
      >
        <ShoppingBag className="h-5 w-5" />
        <span className="tabular-nums">
          {count} · {formatARS(total)}
        </span>
        <span className="sr-only">Ver mi pedido</span>
      </button>
    </div>
  );
}
