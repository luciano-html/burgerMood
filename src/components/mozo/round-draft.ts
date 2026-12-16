"use client";

import { useCallback, useEffect, useState } from "react";
import type { AddonRequest } from "@/lib/addons";
import type { AddonConfig, Product, ProductVariant } from "@/types/domain";

/**
 * Ronda a medio cargar. Vive solo en el celular (localStorage por cuenta de mesa): el sondeo de
 * 2,5 s nunca la toca, y salir de la pantalla, recargar o perder la sesión no la borra.
 * Se borra al mandarla a cocina o al descartarla.
 */
export interface DraftLine {
  key: string;
  productId: string;
  variantId: string;
  quantity: number;
  comment: string;
  addons: AddonRequest[];
}

const PREFIX = "bm_mozo_ronda_";
const MAX_QTY = 30;

function storageKey(sessionId: string) {
  return `${PREFIX}${sessionId}`;
}

export function readDraft(sessionId: string): DraftLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey(sessionId));
    const parsed = raw ? (JSON.parse(raw) as DraftLine[]) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => l && l.productId && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function draftCount(sessionId: string): number {
  return readDraft(sessionId).reduce((sum, l) => sum + l.quantity, 0);
}

/** Borra los borradores de cuentas que ya no están abiertas. */
export function pruneDrafts(activeSessionIds: string[]) {
  if (typeof window === "undefined") return;
  const keep = new Set(activeSessionIds.map(storageKey));
  for (let i = window.localStorage.length - 1; i >= 0; i--) {
    const key = window.localStorage.key(i);
    if (key?.startsWith(PREFIX) && !keep.has(key)) window.localStorage.removeItem(key);
  }
}

export function resolveLine(line: DraftLine, products: Product[]) {
  const product = products.find((p) => p.id === line.productId);
  const variant = product?.variants.find((v) => v.id === line.variantId);
  return product && variant ? { product, variant } : null;
}

export function lineUnitPrice(variant: ProductVariant, line: DraftLine, addons: AddonConfig[]): number {
  return (
    variant.price +
    line.addons.reduce((sum, req) => {
      const config = addons.find((a) => a.id === req.id);
      return sum + (config ? config.price * (req.quantity ?? 1) : 0);
    }, 0)
  );
}

export function useRoundDraft(sessionId: string) {
  const [lines, setLines] = useState<DraftLine[]>(() => readDraft(sessionId));

  useEffect(() => {
    try {
      if (lines.length === 0) window.localStorage.removeItem(storageKey(sessionId));
      else window.localStorage.setItem(storageKey(sessionId), JSON.stringify(lines));
    } catch {
      // Sin almacenamiento (modo privado lleno): la ronda sigue en memoria
    }
  }, [lines, sessionId]);

  /** Suma una unidad. Se junta con una línea igual solo si no tiene agregados ni nota. */
  const add = useCallback((productId: string, variantId: string) => {
    setLines((prev) => {
      const same = prev.find(
        (l) => l.productId === productId && l.variantId === variantId && !l.comment.trim() && l.addons.length === 0
      );
      if (same) {
        return prev.map((l) => (l === same ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + 1) } : l));
      }
      const key = `${productId}__${variantId}__${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
      return [...prev, { key, productId, variantId, quantity: 1, comment: "", addons: [] }];
    });
  }, []);

  /** Resta una unidad de la última línea de ese producto y tamaño. */
  const subtract = useCallback((productId: string, variantId: string) => {
    setLines((prev) => {
      const index = prev.map((l) => l.productId === productId && l.variantId === variantId).lastIndexOf(true);
      if (index < 0) return prev;
      const line = prev[index];
      if (line.quantity <= 1) return prev.filter((_, i) => i !== index);
      return prev.map((l, i) => (i === index ? { ...l, quantity: l.quantity - 1 } : l));
    });
  }, []);

  const update = useCallback((key: string, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }, []);

  const remove = useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }, []);

  const restore = useCallback((line: DraftLine, index: number) => {
    setLines((prev) => {
      const next = [...prev];
      next.splice(Math.min(index, next.length), 0, line);
      return next;
    });
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const quantityOf = (productId: string, variantId?: string) =>
    lines
      .filter((l) => l.productId === productId && (!variantId || l.variantId === variantId))
      .reduce((sum, l) => sum + l.quantity, 0);

  return { lines, add, subtract, update, remove, restore, clear, quantityOf };
}

export type RoundDraft = ReturnType<typeof useRoundDraft>;

/** Lo que espera `add_round`. */
export function toRoundItems(lines: DraftLine[]) {
  return lines.map((line) => ({
    productId: line.productId,
    variantId: line.variantId,
    quantity: line.quantity,
    comment: line.comment.trim(),
    addons: line.addons.length ? line.addons.map((a) => ({ id: a.id, quantity: a.quantity ?? 1 })) : undefined,
  }));
}
