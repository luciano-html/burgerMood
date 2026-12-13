"use client";

import React, { useCallback, useState } from "react";
import { Trash2 } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import { cartUnitPrice, type CartItem } from "@/components/store/cart";
import { hasArt, ProductArt } from "@/components/store/ProductVisuals";
import { UndoBanner } from "@/components/UndoBanner";
import { mergeRemovedIntoComment } from "@/lib/burger-modules";
import { formatARS } from "@/lib/format";
import type { Product } from "@/types/domain";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  subtotal: number;
  allProducts: Product[];
  isOpen: boolean;
  onQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onRestore: (item: CartItem, index: number) => void;
  onContinue: () => void;
  /** Si se pasa, cada línea se puede volver a armar. */
  onEdit?: (item: CartItem) => void;
}

export function CartDrawer(props: CartDrawerProps) {
  const { open, onClose, cart, subtotal, allProducts, isOpen, onQty, onRemove, onRestore, onContinue, onEdit } = props;
  const [removed, setRemoved] = useState<{ item: CartItem; index: number } | null>(null);
  const dismiss = useCallback(() => setRemoved(null), []);

  return (
    <Sheet open={open} onClose={onClose} title="Tu pedido" closeLabel="Cerrar pedido" className="v3-drawer">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        <UndoBanner
          message={removed ? `Quitaste ${removed.item.product.name}.` : null}
          onUndo={() => {
            if (removed) onRestore(removed.item, removed.index);
            setRemoved(null);
          }}
          onDismiss={dismiss}
        />
        {cart.length === 0 && <p className="py-8 text-center text-ink-soft">Todavía no agregaste nada.</p>}
        <ul className="divide-y divide-line">
          {cart.map((item, index) => {
            const note = mergeRemovedIntoComment(item.removedIngredients, item.comment);
            return (
              <li key={item.key} className="flex gap-3 py-3">
                {hasArt(item.product, allProducts) && (
                  <ProductArt product={item.product} allProducts={allProducts} className="h-16 w-16 shrink-0 self-start rounded-lg !bg-sunken" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="v3-display text-2xl">{item.product.name}</p>
                    <p className="shrink-0 font-extrabold tabular-nums">{formatARS(cartUnitPrice(item) * item.quantity)}</p>
                  </div>
                  <div className="text-sm text-ink-soft">
                    {item.product.variants.length > 1 && <p>{item.variant.label}</p>}
                    {item.addons.map((addon) => (
                      <p key={addon.id}>
                        + {addon.quantity > 1 ? `${addon.quantity}× ` : ""}
                        {addon.name}
                      </p>
                    ))}
                  </div>
                  {note && <p className="mood-note mt-1">{note}</p>}
                  {onEdit && (
                    <button type="button" onClick={() => onEdit(item)} aria-label={`Editar ${item.product.name}`} className="mood-link text-sm">
                      Editar
                    </button>
                  )}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <Stepper
                      label={item.product.name}
                      value={item.quantity}
                      min={1}
                      max={30}
                      onChange={(value) => onQty(item.key, value - item.quantity)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setRemoved({ item, index });
                        onRemove(item.key);
                      }}
                      aria-label={`Quitar ${item.product.name} del pedido`}
                      className="mood-icon-btn !border-transparent !text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="space-y-3 border-t border-line p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <p className="flex items-baseline justify-between gap-3">
          <span className="text-sm text-ink-soft">Subtotal</span>
          <span className="v3-display text-3xl tabular-nums">{formatARS(subtotal)}</span>
        </p>
        <button
          type="button"
          onClick={onContinue}
          disabled={cart.length === 0 || !isOpen}
          className="mood-btn v3-nudge w-full uppercase"
        >
          {isOpen ? "Continuar al checkout" : "Local cerrado"}
        </button>
      </div>
    </Sheet>
  );
}
