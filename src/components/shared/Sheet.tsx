"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  closeLabel: string;
  children: React.ReactNode;
  /** Para el panel: botonera y resumen lado a lado. */
  wide?: boolean;
  /** Clase extra para el `<dialog>`: la versión 3 lo vuelve panel lateral o le cambia la entrada. */
  className?: string;
}

/**
 * Diálogo de la tienda: sube desde abajo en el celular y va centrado en pantallas grandes.
 * Los hijos arman el cuerpo con scroll y el pie fijo.
 */
export function Sheet({ open, onClose, title, closeLabel, children, wide, className = "" }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // Si el padre ya la cerró (`open=false`), el evento `close` nativo que llega después no es un cierre del usuario:
  // avisarlo pisaría a otra hoja que se acaba de abrir (pasar de «Más» a «Ver la cuenta»).
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Cierre al tocar afuera en navegadores sin `closedby`
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.bottom &&
        rect.left <= event.clientX &&
        event.clientX <= rect.right;
      if (!inside) dialog.close();
    };
    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={() => {
        if (openRef.current) onClose();
      }}
      className={`mood-sheet m-auto mb-0 w-full max-w-full rounded-t-2xl border-0 bg-paper p-0 text-ink shadow-sheet sm:mb-auto sm:rounded-2xl ${
        wide ? "sm:max-w-5xl" : "sm:max-w-lg"
      } ${className}`}
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line py-2 pl-4 pr-3">
          <h2 id={titleId} className="mood-name text-[1.875rem]">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label={closeLabel} className="mood-icon-btn">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
