"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Loader2, Search } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import { ORDER_CODE_PREFIX } from "@/lib/brand";
import { formatTimeAR } from "@/lib/format";
import { readRecentOrders, type RecentOrder } from "@/lib/recent-orders";
import { buildTrackingPath } from "@/lib/site";

interface OrderLookupDialogProps {
  open: boolean;
  onClose: () => void;
}


export function OrderLookupDialog({ open, onClose }: OrderLookupDialogProps) {
  const router = useRouter();
  const wasOpenRef = useRef(false);
  const codeId = useId();
  const phoneId = useId();
  const errorId = useId();

  const [code, setCode] = useState("");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setErrorMsg(null);
      setRecentOrders(readRecentOrders());
    }
    wasOpenRef.current = open;
  }, [open]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;

    const cleanCode = code.trim();
    if (!cleanCode || phoneLast4.length !== 4) {
      setErrorMsg("Completá el número de pedido y los últimos 4 dígitos de tu teléfono.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleanCode, phone_last4: phoneLast4 }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        code?: string;
        k?: string;
        error?: string;
      };
      if (!res.ok || !data.code || !data.k) {
        setErrorMsg(data.error ?? "No pudimos buscar el pedido. Probá de nuevo.");
        return;
      }
      router.push(buildTrackingPath(data.code, data.k));
      onClose();
    } catch {
      setErrorMsg("Sin conexión. Revisá tu internet y probá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Seguí tu pedido" closeLabel="Cerrar búsqueda de pedido">
      <div className="space-y-5 overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4">
        {recentOrders.length > 0 && (
          <section aria-label="Pedidos hechos desde este celular">
            <h3 className="mb-2 text-lg font-bold">Tus pedidos en este celular</h3>
            <ul className="space-y-2">
              {recentOrders.map((recent) => (
                <li key={recent.code}>
                  <a
                    href={buildTrackingPath(recent.code, recent.k)}
                    onClick={(event) => {
                      event.preventDefault();
                      router.push(buildTrackingPath(recent.code, recent.k));
                      onClose();
                    }}
                    className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-line-strong bg-surface px-3.5 py-2 hover:bg-sunken"
                  >
                    <span className="font-mono text-sm font-bold">#{recent.code}</span>
                    <span className="inline-flex items-center gap-1.5 text-sm text-ink-soft tabular-nums">
                      {formatTimeAR(recent.created_at)} hs
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {recentOrders.length > 0 && <h3 className="text-lg font-bold">Buscar otro pedido</h3>}
          <div>
            <label htmlFor={codeId} className="mood-label">
              Número de pedido
            </label>
            <input
              id={codeId}
              value={code}
              onChange={(e) => setCode(e.target.value.slice(0, 16))}
              placeholder={`${ORDER_CODE_PREFIX}-131`}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              required
              aria-invalid={Boolean(errorMsg)}
              aria-describedby={errorMsg ? errorId : undefined}
              className="mood-field font-mono uppercase"
            />
          </div>
          <div>
            <label htmlFor={phoneId} className="mood-label">
              Últimos 4 dígitos del teléfono
            </label>
            <input
              id={phoneId}
              value={phoneLast4}
              onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="1234"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              required
              aria-invalid={Boolean(errorMsg)}
              aria-describedby={errorMsg ? errorId : undefined}
              className="mood-field tracking-[0.3em] tabular-nums"
            />
            <p className="mt-1 text-sm text-ink-soft">El mismo teléfono que cargaste al pedir.</p>
          </div>

          {errorMsg && (
            <p id={errorId} role="alert" className="mood-error">
              {errorMsg}
            </p>
          )}

          <button type="submit" disabled={submitting} className="mood-btn w-full">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                Buscando…
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Ver estado
              </>
            )}
          </button>
        </form>

        <p className="text-center text-sm text-ink-soft">¿Pediste en el local? Consultá en el mostrador.</p>
      </div>
    </Sheet>
  );
}
