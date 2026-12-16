"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Eye, Loader2, Plus, Search, Send, Trash2 } from "lucide-react";
import { AddonPicker } from "@/components/shared/AddonPicker";
import { Sheet } from "@/components/shared/Sheet";
import { Stepper } from "@/components/shared/Stepper";
import { UndoBanner } from "@/components/UndoBanner";
import { panelFetch } from "@/components/admin/panel-api";
import { getAvailableAddonsForProduct } from "@/lib/addons";
import { formatComboSummary } from "@/lib/combos";
import { formatARS } from "@/lib/format";
import type { Order, Product, StoreSettings } from "@/types/domain";
import { BottomBar, ErrorNote, ScreenHeader } from "./mozo-ui";
import { lineUnitPrice, resolveLine, toRoundItems, useRoundDraft, type DraftLine } from "./round-draft";

function shortVariant(label: string): string {
  const lower = label.toLowerCase();
  if (lower.startsWith("simple")) return "Simple";
  if (lower.startsWith("doble")) return "Doble";
  if (lower.startsWith("triple")) return "Triple";
  return label;
}

export function RoundScreen({
  sessionId,
  tableName,
  roundNumber,
  products,
  settings,
  offline,
  onBack,
  onSent,
  onUnauthorized,
}: {
  sessionId: string;
  tableName: string;
  roundNumber: number;
  products: Product[];
  settings: StoreSettings;
  offline: boolean;
  onBack: () => void;
  onSent: (round: Order) => void;
  onUnauthorized: () => void;
}) {
  const draft = useRoundDraft(sessionId);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addons = settings.addons ?? [];
  const categories = settings.categories ?? [];
  const names = useMemo(() => {
    const map = new Map(categories.map((c) => [c.id, c.name]));
    map.set("combos", "Promos");
    return map;
  }, [categories]);
  const available = useMemo(() => products.filter((p) => p.is_available), [products]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return available.filter(
      (p) => (category === "all" || p.category === category) && (!q || p.name.toLowerCase().includes(q))
    );
  }, [available, category, query]);

  const resolved = draft.lines
    .map((line) => ({ line, item: resolveLine(line, products) }))
    .filter((x): x is { line: DraftLine; item: NonNullable<ReturnType<typeof resolveLine>> } => x.item !== null);
  const count = resolved.reduce((s, { line }) => s + line.quantity, 0);
  const total = resolved.reduce((s, { line, item }) => s + lineUnitPrice(item.variant, line, addons) * line.quantity, 0);

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const data = await panelFetch<{ round: Order }>(`/api/tables/${sessionId}`, {
        method: "POST",
        body: { action: "add_round", items: toRoundItems(resolved.map((r) => r.line)) },
        onUnauthorized,
      });
      draft.clear();
      setReviewOpen(false);
      onSent(data.round);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo mandar la ronda.");
    } finally {
      setSending(false);
    }
  };

  const chip = (id: string, label: string) => (
    <button
      key={id}
      type="button"
      aria-pressed={category === id}
      onClick={() => setCategory(id)}
      className={`min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-bold ${
        category === id ? "border-ink bg-ink text-surface" : "border-line-strong bg-surface text-ink"
      }`}
    >
      {label}
    </button>
  );

  const sendButton = (
    <button
      type="button"
      disabled={sending || count === 0 || offline}
      onClick={() => void send()}
      className="mood-btn w-full tabular-nums"
    >
      {sending ? <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" /> : <Send className="h-5 w-5" />}
      {sending ? "Mandando…" : offline ? "Sin conexión: esperá para mandar" : "Mandar a cocina"}
    </button>
  );

  return (
    <>
      <ScreenHeader title={`Ronda ${roundNumber} · ${tableName}`} onBack={onBack} backLabel="Volver a la mesa">
        <div className="space-y-2">
          <label className="relative block">
            <span className="sr-only">Buscar en la carta</span>
            <Search className="pointer-events-none absolute left-3.5 top-4 h-4 w-4 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en la carta"
              className="mood-field pl-10"
            />
          </label>
          <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5">
            {chip("all", "Todo")}
            {available.some((p) => p.category === "combos") && chip("combos", "Promos")}
            {categories.map((c) => chip(c.id, c.name))}
          </div>
        </div>
      </ScreenHeader>

      <main className="mx-auto max-w-[33.5rem] px-3 pb-48 pt-3">
        {visible.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-line-strong p-5 text-center text-base text-ink-soft">
            {query.trim() ? `No hay nada que se llame «${query.trim()}».` : "No hay productos disponibles en esta categoría."}
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {visible.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                subtitle={
                  product.combo_items?.length
                    ? formatComboSummary(product.combo_items, 1, products)
                    : names.get(product.category) ?? ""
                }
                draft={draft}
                allProducts={products}
              />
            ))}
          </ul>
        )}
      </main>

      <BottomBar>
        <ErrorNote>{error}</ErrorNote>
        <button
          type="button"
          disabled={count === 0}
          onClick={() => setReviewOpen(true)}
          aria-haspopup="dialog"
          className="flex min-h-11 w-full items-center justify-between gap-2 text-base font-bold disabled:text-ink-muted"
        >
          <span className="tabular-nums">
            {count === 0 ? "Tocá + para sumar productos" : `${count} ${count === 1 ? "producto" : "productos"} · ${formatARS(total)}`}
          </span>
          {count > 0 && (
            <span className="inline-flex items-center gap-1 text-orange-deep underline underline-offset-4">
              Revisar <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
        </button>
        {sendButton}
      </BottomBar>

      <ReviewSheet
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title={`Ronda ${roundNumber} · ${tableName}`}
        resolved={resolved}
        draft={draft}
        settings={settings}
        products={products}
        error={error}
        footer={sendButton}
      />
    </>
  );
}

function ProductRow({
  product,
  subtitle,
  draft,
  allProducts,
}: {
  product: Product;
  subtitle: string;
  draft: ReturnType<typeof useRoundDraft>;
  allProducts: Product[];
}) {
  const [infoOpen, setInfoOpen] = useState(false);
  const hasInfo = Boolean(product.description?.trim() || product.ingredients?.length || product.combo_items?.length);
  const single = product.variants.length === 1 ? product.variants[0] : null;
  const qty = single ? draft.quantityOf(product.id, single.id) : 0;

  return (
    <li className="flex min-h-[4rem] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
      <div className="min-w-0 flex-1 basis-36">
        <p className="text-base font-bold leading-snug">{product.name}</p>
        <p className="text-sm tabular-nums text-ink-muted">
          {single ? formatARS(single.price) : subtitle}
          {single && subtitle && product.combo_items?.length ? ` · ${subtitle}` : ""}
        </p>
      </div>
      {hasInfo && (
        <>
          <button
            type="button"
            onClick={() => setInfoOpen(true)}
            aria-label={`Ver ingredientes de ${product.name}`}
            aria-haspopup="dialog"
            className="mood-icon-btn shrink-0"
          >
            <Eye className="h-5 w-5" aria-hidden="true" />
          </button>
          <ProductInfoSheet product={product} products={allProducts} open={infoOpen} onClose={() => setInfoOpen(false)} />
        </>
      )}
      {single ? (
        qty === 0 ? (
          <button
            type="button"
            onClick={() => draft.add(product.id, single.id)}
            aria-label={`Sumar ${product.name}`}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-orange text-ink active:scale-95 motion-reduce:transition-none"
          >
            <Plus className="h-6 w-6" />
          </button>
        ) : (
          <Stepper
            label={product.name}
            value={qty}
            min={0}
            max={30}
            onChange={(next) => (next > qty ? draft.add(product.id, single.id) : draft.subtract(product.id, single.id))}
          />
        )
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {product.variants.map((variant) => {
            const n = draft.quantityOf(product.id, variant.id);
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => draft.add(product.id, variant.id)}
                aria-label={`Sumar ${product.name} ${variant.label}${n ? ` (van ${n})` : ""}`}
                className={`inline-flex min-h-12 items-center gap-1.5 rounded-full border px-3 text-sm font-bold tabular-nums ${
                  n > 0 ? "border-orange-deep bg-orange-tint" : "border-line-strong bg-surface"
                }`}
              >
                {shortVariant(variant.label)}
                <span className="font-semibold text-ink-soft">{formatARS(variant.price)}</span>
                {n > 0 && <span className="rounded-full bg-ink px-1.5 text-xs text-surface">{n}</span>}
              </button>
            );
          })}
        </div>
      )}
    </li>
  );
}

/** Qué lleva el producto, para que el mozo conteste sin ir a preguntarle a cocina. */
function ProductInfoSheet({
  product,
  products,
  open,
  onClose,
}: {
  product: Product;
  products: Product[];
  open: boolean;
  onClose: () => void;
}) {
  const items = product.ingredients ?? [];
  return (
    <Sheet open={open} onClose={onClose} title={product.name} closeLabel="Cerrar los ingredientes">
      {open && (
        <div className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-base">
          {product.description?.trim() && <p>{product.description.trim()}</p>}
          {product.bread && (
            <p>
              <span className="font-bold">Pan:</span> {product.bread}
            </p>
          )}
          {items.length > 0 && (
            <section aria-label="Ingredientes">
              <h3 className="mb-1 font-extrabold">Ingredientes</h3>
              <ul className="space-y-1">
                {items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span>{item.name}</span>
                    {item.quantity > 1 && <span className="tabular-nums text-ink-soft">×{item.quantity}</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-sm text-ink-soft">Las cantidades que se repiten son por medallón.</p>
            </section>
          )}
          {product.includes_fries && <p className="font-bold">Incluye porción de papas.</p>}
          {product.combo_items?.length ? (
            <section aria-label="Qué trae">
              <h3 className="mb-1 font-extrabold">Qué trae</h3>
              <p>{formatComboSummary(product.combo_items, 1, products)}</p>
            </section>
          ) : null}
        </div>
      )}
    </Sheet>
  );
}

function ReviewSheet({
  open,
  onClose,
  title,
  resolved,
  draft,
  settings,
  products,
  error,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  resolved: Array<{ line: DraftLine; item: NonNullable<ReturnType<typeof resolveLine>> }>;
  draft: ReturnType<typeof useRoundDraft>;
  settings: StoreSettings;
  products: Product[];
  error: string | null;
  footer: React.ReactNode;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ line: DraftLine; index: number; name: string } | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const addons = settings.addons ?? [];
  const categories = settings.categories ?? [];

  return (
    <Sheet open={open} onClose={onClose} title={title} closeLabel="Cerrar la revisión">
      {open && (
        <>
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
            <UndoBanner
              message={removed ? `Sacaste ${removed.name}.` : null}
              onUndo={() => {
                if (removed) draft.restore(removed.line, removed.index);
                setRemoved(null);
              }}
              onDismiss={() => setRemoved(null)}
            />
            {resolved.length === 0 ? (
              <p className="text-base text-ink-soft">La ronda está vacía.</p>
            ) : (
              <ul className="space-y-2.5">
                {resolved.map(({ line, item }, index) => {
                  const offered = getAvailableAddonsForProduct(item.product, addons, categories);
                  const extras = line.addons.length + (line.comment.trim() ? 1 : 0);
                  const expanded = openKey === line.key;
                  const name = `${item.product.name}${item.product.variants.length > 1 ? ` ${item.variant.label}` : ""}`;
                  return (
                    <li key={line.key} className="rounded-2xl border border-line bg-surface p-3">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-bold leading-snug">{name}</p>
                          {item.product.combo_items?.length ? (
                            <p className="text-sm text-ink-muted">
                              {formatComboSummary(item.product.combo_items, line.quantity, products)}
                            </p>
                          ) : null}
                          <p className="text-sm font-semibold tabular-nums">
                            {formatARS(lineUnitPrice(item.variant, line, addons) * line.quantity)}
                          </p>
                        </div>
                        <Stepper
                          label={name}
                          value={line.quantity}
                          min={1}
                          max={30}
                          onChange={(q) => draft.update(line.key, { quantity: q })}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setRemoved({ line, index, name });
                            draft.remove(line.key);
                          }}
                          aria-label={`Sacar ${name}`}
                          className="mood-icon-btn"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setOpenKey(expanded ? null : line.key)}
                        className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-orange-deep underline underline-offset-4"
                      >
                        {offered.length > 0 ? "Agregados y nota" : "Nota para cocina"}
                        {extras > 0 && <span className="tabular-nums"> ({extras})</span>}
                        <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
                      </button>
                      {expanded && (
                        <div className="mt-1 space-y-3">
                          {offered.length > 0 && (
                            <AddonPicker
                              legend="Agregados"
                              addons={offered}
                              value={line.addons}
                              onChange={(value) => draft.update(line.key, { addons: value })}
                            />
                          )}
                          <label className="block">
                            <span className="mood-label">Nota para cocina</span>
                            <input
                              type="text"
                              maxLength={220}
                              value={line.comment}
                              onChange={(e) => draft.update(line.key, { comment: e.target.value })}
                              placeholder="Sin cebolla, bien cocida…"
                              className="mood-field"
                            />
                          </label>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {resolved.length > 0 &&
              (confirmDiscard ? (
                <div className="space-y-2 rounded-2xl border border-danger bg-danger-tint p-3">
                  <p className="text-base font-bold text-danger">¿Descartar toda la ronda?</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        draft.clear();
                        setConfirmDiscard(false);
                        onClose();
                      }}
                      className="mood-btn-2 flex-1 border-danger text-danger"
                    >
                      Sí, descartar
                    </button>
                    <button type="button" onClick={() => setConfirmDiscard(false)} className="mood-btn-2 flex-1">
                      No
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(true)}
                  className="min-h-11 text-sm font-bold text-danger underline underline-offset-4"
                >
                  Descartar la ronda
                </button>
              ))}
          </div>
          <div className="space-y-2 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <ErrorNote>{error}</ErrorNote>
            {footer}
          </div>
        </>
      )}
    </Sheet>
  );
}
