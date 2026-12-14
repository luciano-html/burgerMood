"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { formatARS } from "@/lib/format";
import type { Order } from "@/types/domain";

export function ConfirmDeleteOrderDialog({
  order,
  onClose,
  onDeleted,
  onUnauthorized,
}: {
  order: Order | null;
  onClose: () => void;
  onDeleted: (deletedSnapshot: Order) => void;
  onUnauthorized: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (order) {
      setErrorMsg(null);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [order]);

  // Fallback obligatorio (modern-web-guidance: light-dismiss-a-dialog)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (isDialogContent) return;
      dialog.close();
    };

    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, []);

  const handleConfirm = async () => {
    if (!order) return;
    const snapshot: Order = { ...order, items: order.items.map((it) => ({ ...it })) };
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/orders/${order.code}`, {
        method: "DELETE",
        headers: {
        },
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo eliminar la comanda.");
      }
      onDeleted(snapshot);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error al eliminar.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-full max-w-md rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl"
    >
      {order && (
        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 id={titleId} className="text-base font-extrabold text-ink">
              Eliminar comanda <span className="font-mono text-orange-deep">#{order.code}</span>
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar confirmación de borrado"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-paper text-ink hover:border-line-strong"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3 px-5 py-4 text-xs text-ink-soft">
            <p>
              ¿Seguro que querés eliminar el pedido de{" "}
              <strong className="text-ink">{order.customer_name}</strong> por{" "}
              <strong className="text-orange-deep tabular-nums">{formatARS(order.total)}</strong>?
            </p>
            <p>
              Luego de eliminarlo tendrás el botón <strong className="text-ink">Deshacer</strong>{" "}
              arriba del tablero si fue un toque accidental.
            </p>

            {errorMsg && (
              <p className="rounded-xl border border-danger bg-danger-tint p-3 font-semibold text-danger">
                {errorMsg}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line bg-paper px-4 py-2.5 text-xs font-bold text-ink-soft hover:text-ink min-h-11"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirm()}
              className="rounded-xl border border-danger bg-danger-tint px-4 py-2.5 text-xs font-extrabold text-danger hover:bg-danger-tint disabled:opacity-50 min-h-11"
            >
              {deleting ? "Eliminando..." : "Sí, eliminar comanda"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
