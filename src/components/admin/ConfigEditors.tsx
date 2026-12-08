"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { UndoBanner } from "@/components/UndoBanner";
import { panelFetch } from "@/components/admin/panel-api";
import { CHEESE_TYPE_LABELS, CHEESE_TYPES } from "@/lib/supplies";
import type { AddonConfig, CheeseType, StoreSettings, TableConfig } from "@/types/domain";

interface EditorProps {
  settings: StoreSettings;
  onSaved: () => void;
  onUnauthorized: () => void;
}

/**
 * Lista editable que se guarda entera en PATCH /api/settings. Mientras haya cambios sin guardar,
 * el polling no la pisa.
 */
function useDraftList<T extends { id: string }>(
  field: "addons" | "tables",
  source: T[],
  { onSaved, onUnauthorized }: Omit<EditorProps, "settings">
) {
  const [rows, setRows] = useState<T[]>(source);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [removed, setRemoved] = useState<{ row: T; index: number } | null>(null);
  const dirtyRef = useRef(false);
  const key = JSON.stringify(source);

  useEffect(() => {
    if (!dirtyRef.current) setRows(source);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const change = (next: (prev: T[]) => T[]) => {
    dirtyRef.current = true;
    setDirty(true);
    setMessage(null);
    setRows(next);
  };

  return {
    rows,
    dirty,
    busy,
    message,
    removed,
    dismissUndo: () => setRemoved(null),
    update: (index: number, patch: Partial<T>) =>
      change((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r))),
    add: (row: T) => change((prev) => [...prev, row]),
    remove: (index: number) => {
      setRemoved({ row: rows[index], index });
      change((prev) => prev.filter((_, i) => i !== index));
    },
    undo: () => {
      if (!removed) return;
      change((prev) => {
        const next = [...prev];
        next.splice(Math.min(next.length, removed.index), 0, removed.row);
        return next;
      });
      setRemoved(null);
    },
    move: (index: number, delta: -1 | 1) =>
      change((prev) => {
        const next = [...prev];
        const target = index + delta;
        if (target < 0 || target >= next.length) return prev;
        [next[index], next[target]] = [next[target], next[index]];
        return next;
      }),
    save: async () => {
      setBusy(true);
      setMessage(null);
      try {
        const data = await panelFetch<{ settings?: StoreSettings }>("/api/settings", {
          method: "PATCH",
          body: { [field]: rows },
          onUnauthorized,
        });
        dirtyRef.current = false;
        setDirty(false);
        setRemoved(null);
        if (data.settings?.[field]) setRows(data.settings[field] as unknown as T[]);
        setMessage({ ok: true, text: "Cambios guardados." });
        onSaved();
      } catch (err) {
        setMessage({ ok: false, text: err instanceof Error ? err.message : "No se pudo guardar." });
      } finally {
        setBusy(false);
      }
    },
  };
}

function SaveBar({
  list,
}: {
  list: { dirty: boolean; busy: boolean; message: { ok: boolean; text: string } | null; save: () => Promise<void> };
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={!list.dirty || list.busy} onClick={() => void list.save()} className="mood-btn min-h-11 text-sm">
        {list.busy && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
        {list.busy ? "Guardando…" : "Guardar"}
      </button>
      {list.message && (
        <p role="status" className={`text-sm font-bold ${list.message.ok ? "text-done" : "text-danger"}`}>
          {list.message.text}
        </p>
      )}
    </div>
  );
}

const section = "space-y-3 rounded-2xl border border-line bg-surface p-4";

function Field({ label, className = "", ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${className}`}>
      <span className="mood-label">{label}</span>
      <input {...props} className="mood-field" />
    </label>
  );
}

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}`;
const digits = (value: string) => Number(value.replace(/\D/g, "")) || 0;

export function AddonsEditor({ settings, ...rest }: EditorProps) {
  const list = useDraftList<AddonConfig>("addons", settings.addons ?? [], rest);

  return (
    <section className={section}>
      <div>
        <h2 className="text-lg font-bold">Agregados</h2>
        <p className="text-sm text-ink-soft">
          Se ofrecen en los productos con tamaños. Medallones y quesos se cuentan en el cierre.
        </p>
      </div>
      <UndoBanner
        message={list.removed ? `Quitaste ${list.removed.row.name || "un agregado"}. Falta guardar.` : null}
        onUndo={list.undo}
        onDismiss={list.dismissUndo}
      />
      <ul className="space-y-3">
        {list.rows.map((addon, index) => (
          <li key={addon.id} className="grid grid-cols-2 gap-2 border-b border-line pb-3 sm:grid-cols-4">
            <Field
              label="Nombre"
              className="col-span-2 sm:col-span-3"
              maxLength={60}
              value={addon.name}
              onChange={(e) => list.update(index, { name: e.target.value })}
            />
            <Field
              label="Precio"
              inputMode="numeric"
              value={String(addon.price)}
              onChange={(e) => list.update(index, { price: digits(e.target.value) })}
            />
            <Field
              label="Medallones"
              inputMode="numeric"
              value={String(addon.patties ?? 0)}
              onChange={(e) => list.update(index, { patties: digits(e.target.value) })}
            />
            <label className="block">
              <span className="mood-label">Queso</span>
              <select
                className="mood-field"
                value={addon.cheese_type ?? ""}
                onChange={(e) => list.update(index, { cheese_type: (e.target.value || null) as CheeseType | null })}
              >
                <option value="">Sin queso</option>
                {CHEESE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {CHEESE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>
            <Field
              label="Fetas"
              inputMode="numeric"
              disabled={!addon.cheese_type}
              value={String(addon.cheese_quantity ?? 0)}
              onChange={(e) => list.update(index, { cheese_quantity: digits(e.target.value) })}
            />
            <div className="flex items-end justify-between gap-2">
              <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-orange-deep"
                  checked={addon.is_available}
                  onChange={(e) => list.update(index, { is_available: e.target.checked })}
                />
                Disponible
              </label>
              <button
                type="button"
                onClick={() => list.remove(index)}
                aria-label={`Quitar ${addon.name || "agregado"}`}
                className="mood-icon-btn hover:border-danger hover:text-danger"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => list.add({ id: newId("agregado"), name: "", price: 0, is_available: true })}
        className="mood-btn-2"
      >
        <Plus className="h-4 w-4" />
        Nuevo agregado
      </button>
      <SaveBar list={list} />
    </section>
  );
}

export function TablesEditor({ settings, ...rest }: EditorProps) {
  const list = useDraftList<TableConfig>("tables", settings.tables ?? [], rest);

  return (
    <section className={section}>
      <div>
        <h2 className="text-lg font-bold">Mesas</h2>
        <p className="text-sm text-ink-soft">
          El orden de esta lista es el orden en el salón. Una mesa sin nombre no se guarda.
        </p>
      </div>
      <UndoBanner
        message={list.removed ? `Quitaste ${list.removed.row.name || "una mesa"}. Falta guardar.` : null}
        onUndo={list.undo}
        onDismiss={list.dismissUndo}
      />
      <ul className="space-y-3">
        {list.rows.map((table, index) => (
          <li key={table.id} className="grid grid-cols-2 gap-2 border-b border-line pb-3 sm:grid-cols-4">
            <Field label="Nombre" maxLength={40} value={table.name} onChange={(e) => list.update(index, { name: e.target.value })} />
            <Field label="Código" maxLength={6} value={table.code} onChange={(e) => list.update(index, { code: e.target.value })} />
            <Field label="Sector" maxLength={30} value={table.area} onChange={(e) => list.update(index, { area: e.target.value })} />
            <Field
              label="Lugares"
              inputMode="numeric"
              value={String(table.capacity)}
              onChange={(e) => list.update(index, { capacity: digits(e.target.value) })}
            />
            <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 sm:col-span-4">
              <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-orange-deep"
                  checked={table.is_active}
                  onChange={(e) => list.update(index, { is_active: e.target.checked })}
                />
                Activa
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => list.move(index, -1)}
                  aria-label={`Subir ${table.name || "mesa"}`}
                  className="mood-icon-btn"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={index === list.rows.length - 1}
                  onClick={() => list.move(index, 1)}
                  aria-label={`Bajar ${table.name || "mesa"}`}
                  className="mood-icon-btn"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => list.remove(index)}
                  aria-label={`Quitar ${table.name || "mesa"}`}
                  className="mood-icon-btn hover:border-danger hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() =>
          list.add({ id: newId("mesa"), name: "", code: "", area: "Salón", capacity: 4, is_active: true })
        }
        className="mood-btn-2"
      >
        <Plus className="h-4 w-4" />
        Nueva mesa
      </button>
      <SaveBar list={list} />
    </section>
  );
}

/** El servidor nunca devuelve el PIN (ni si existe), así que el campo siempre arranca vacío. */
export function WaiterPinField({ onSaved, onUnauthorized }: Omit<EditorProps, "settings">) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const send = async (value: string | null, done: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await panelFetch("/api/settings", { method: "PATCH", body: { waiter_pin: value }, onUnauthorized });
      setPin("");
      setMessage({ ok: true, text: done });
      onSaved();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "No se pudo guardar." });
    } finally {
      setBusy(false);
      setConfirmRemove(false);
    }
  };

  return (
    <form
      className={section}
      onSubmit={(e) => {
        e.preventDefault();
        void send(pin.trim(), "PIN del mozo guardado.");
      }}
    >
      <div>
        <h2 className="text-lg font-bold">PIN del mozo</h2>
        <p className="text-sm text-ink-soft">
          El mozo entra solo a Mesas y ve Pedidos sin poder cambiarlos. Mínimo 6 caracteres.
        </p>
      </div>
      <p className="mood-note">Al cambiarlo o quitarlo se cierran las sesiones abiertas en otros dispositivos.</p>
      <Field
        label="PIN nuevo del mozo"
        type="password"
        autoComplete="new-password"
        minLength={6}
        maxLength={32}
        value={pin}
        onChange={(e) => setPin(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy || pin.trim().length < 6} className="mood-btn min-h-11 text-sm">
          Guardar PIN
        </button>
        {confirmRemove ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void send(null, "Se quitó el acceso del mozo.")}
            className="mood-btn-2 border-danger bg-danger text-white hover:bg-danger"
          >
            Sí, quitar el acceso
          </button>
        ) : (
          <button type="button" onClick={() => setConfirmRemove(true)} className="mood-btn-2 text-danger">
            Quitar acceso de mozo
          </button>
        )}
      </div>
      {message && (
        <p role="status" className={`text-sm font-bold ${message.ok ? "text-done" : "text-danger"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
