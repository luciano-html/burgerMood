"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Ban, Check, Eye, EyeOff, Loader2, Pencil, Plus } from "lucide-react";
import { panelFetch } from "@/components/admin/panel-api";
import type { Waiter } from "@/types/domain";

const MIN_PIN = 6;

/** Campo de PIN con botón para ver lo que se escribe. El PIN guardado nunca se muestra. */
function PinInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mood-label">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          inputMode="numeric"
          autoComplete="new-password"
          minLength={MIN_PIN}
          maxLength={32}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={`${id}-hint`}
          className="mood-field font-mono tracking-widest"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar el PIN" : "Ver el PIN que escribiste"}
          aria-pressed={visible}
          className="mood-icon-btn h-12 w-12"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <p id={`${id}-hint`} className="mt-1 text-xs text-ink-muted">
        Mínimo {MIN_PIN} caracteres. No puede repetirse con el de otra persona.
      </p>
    </div>
  );
}

type Message = { ok: boolean; text: string } | null;

/**
 * Configuración → Mozos. Cada mozo entra a /mozo con su PIN. No se borran (el historial de mesas
 * los nombra): se desactivan. Cambiar el PIN o desactivar cierra la sesión de ese mozo.
 */
export function WaitersEditor({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [waiters, setWaiters] = useState<Waiter[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const unauthorizedRef = useRef(onUnauthorized);
  unauthorizedRef.current = onUnauthorized;

  const load = useCallback(async () => {
    try {
      const data = await panelFetch<{ waiters: Waiter[] }>("/api/waiters", {
        onUnauthorized: () => unauthorizedRef.current(),
      });
      setWaiters(data.waiters);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "No se pudo leer la lista de mozos.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const data = await panelFetch<{ waiter: Waiter }>("/api/waiters", {
        method: "POST",
        body: { name: name.trim(), pin: pin.trim() },
        onUnauthorized,
      });
      setMessage({ ok: true, text: `${data.waiter.name} ya puede entrar con su PIN.` });
      setName("");
      setPin("");
      setAdding(false);
      await load();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "No se pudo guardar el mozo." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-surface p-4" aria-labelledby="mozos-title">
      <div>
        <h2 id="mozos-title" className="text-lg font-bold">
          Mozos
        </h2>
        <p className="text-sm text-ink-soft">
          Cada mozo entra a <span className="font-mono font-bold text-ink">/mozo</span> con su PIN y solo ve las mesas.
          En la comanda y en cada mesa queda quién cargó, abrió y cobró.
        </p>
      </div>

      {loadError && (
        <p role="alert" className="mood-error">
          {loadError}
        </p>
      )}
      {!waiters && !loadError && (
        <div className="space-y-2" aria-busy="true" aria-label="Cargando mozos">
          <div className="h-14 rounded-xl bg-sunken" />
          <div className="h-14 rounded-xl bg-sunken" />
        </div>
      )}
      {waiters && waiters.length === 0 && (
        <p className="rounded-xl border border-dashed border-line-strong p-3 text-sm text-ink-soft">
          Todavía no cargaste mozos. Agregá el primero con su nombre y un PIN.
        </p>
      )}
      {waiters && waiters.length > 0 && (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {waiters.map((waiter) => (
            <WaiterRow
              key={waiter.id}
              waiter={waiter}
              open={editing === waiter.id}
              onToggle={() => setEditing(editing === waiter.id ? null : waiter.id)}
              onSaved={async (text) => {
                setMessage({ ok: true, text });
                await load();
              }}
              onUnauthorized={onUnauthorized}
            />
          ))}
        </ul>
      )}

      {adding ? (
        <form onSubmit={add} className="space-y-3 rounded-xl border border-line-strong p-3">
          <label className="block">
            <span className="mood-label">Nombre</span>
            <input
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Juan"
              autoComplete="off"
              className="mood-field"
            />
          </label>
          <PinInput id="new-waiter-pin" label="PIN" value={pin} onChange={setPin} />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy || !name.trim() || pin.trim().length < MIN_PIN}
              className="mood-btn min-h-11 text-sm"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
              Guardar mozo
            </button>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setName("");
                setPin("");
              }}
              className="mood-btn-2"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setAdding(true);
            setMessage(null);
          }}
          className="mood-btn-2"
        >
          <Plus className="h-4 w-4" />
          Agregar mozo
        </button>
      )}

      {message && (
        <p role="status" className={`text-sm font-bold ${message.ok ? "text-done" : "text-danger"}`}>
          {message.text}
        </p>
      )}
    </section>
  );
}

function WaiterRow({
  waiter,
  open,
  onToggle,
  onSaved,
  onUnauthorized,
}: {
  waiter: Waiter;
  open: boolean;
  onToggle: () => void;
  onSaved: (message: string) => Promise<void>;
  onUnauthorized: () => void;
}) {
  const [name, setName] = useState(waiter.name);
  const [pin, setPin] = useState("");
  const [confirmOff, setConfirmOff] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bodyId = `waiter-${waiter.id}`;

  useEffect(() => {
    if (!open) {
      setName(waiter.name);
      setPin("");
      setConfirmOff(false);
      setError(null);
    }
  }, [open, waiter.name]);

  const patch = async (body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setError(null);
    try {
      await panelFetch(`/api/waiters/${waiter.id}`, { method: "PATCH", body, onUnauthorized });
      setPin("");
      setConfirmOff(false);
      await onSaved(done);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className={`min-w-0 flex-1 text-base font-bold ${waiter.active ? "" : "text-ink-muted"}`}>{waiter.name}</p>
        {waiter.active ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-done-tint px-2 py-0.5 text-xs font-bold text-done">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Activo
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-voided-tint px-2 py-0.5 text-xs font-bold text-voided">
            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
            Desactivado
          </span>
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={onToggle}
          className="mood-btn-2 px-3"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          {open ? "Cerrar" : "Editar"}
        </button>
      </div>

      {open && (
        <div id={bodyId} className="mt-3 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void patch({ name: name.trim() }, `Guardamos el nombre: ${name.trim()}.`);
            }}
            className="space-y-2"
          >
            <label className="block">
              <span className="mood-label">Nombre</span>
              <input
                type="text"
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mood-field"
              />
            </label>
            <button
              type="submit"
              disabled={busy || !name.trim() || name.trim() === waiter.name}
              className="mood-btn-2"
            >
              Guardar nombre
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void patch({ pin: pin.trim() }, `PIN cambiado. ${waiter.name} tiene que volver a entrar.`);
            }}
            className="space-y-2"
          >
            <PinInput id={`pin-${waiter.id}`} label="PIN nuevo" value={pin} onChange={setPin} />
            <p className="text-sm text-ink-soft">Al cambiarlo, {waiter.name} tiene que volver a entrar.</p>
            <button type="submit" disabled={busy || pin.trim().length < MIN_PIN} className="mood-btn-2">
              Cambiar PIN
            </button>
          </form>

          <div className="space-y-2 border-t border-line pt-3">
            {waiter.active ? (
              confirmOff ? (
                <>
                  <p className="text-sm font-semibold text-danger">
                    {waiter.name} no va a poder entrar y se le cierra la sesión. Lo que ya hizo queda en el historial.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void patch({ active: false }, `${waiter.name} quedó desactivado.`)}
                      className="mood-btn-2 border-danger bg-danger text-white hover:bg-danger"
                    >
                      Sí, desactivar
                    </button>
                    <button type="button" onClick={() => setConfirmOff(false)} className="mood-btn-2">
                      No
                    </button>
                  </div>
                </>
              ) : (
                <button type="button" onClick={() => setConfirmOff(true)} className="mood-btn-2 text-danger">
                  <Ban className="h-4 w-4" aria-hidden="true" />
                  Desactivar
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void patch({ active: true }, `${waiter.name} puede volver a entrar.`)}
                className="mood-btn-2"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Reactivar
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="mood-error">
              {error}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
