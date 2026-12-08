"use client";

import React, { useEffect, useState } from "react";
import { Undo2, X } from "lucide-react";

interface UndoBannerProps {
  message: string | null;
  onUndo: () => void;
  onDismiss: () => void;
  durationMs?: number;
}

export function UndoBanner({
  message,
  onUndo,
  onDismiss,
  durationMs = 8000,
}: UndoBannerProps) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!message || paused) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [message, paused, durationMs, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-orange-deep bg-paper px-3.5 py-2.5 text-xs text-ink shadow-md"
    >
      <span className="font-semibold text-ink-soft">{message}</span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onUndo}
          className="inline-flex items-center gap-1 rounded-lg bg-orange px-2.5 py-1 text-xs font-extrabold text-ink transition hover:bg-orange-hover min-h-11"
        >
          <Undo2 className="h-3.5 w-3.5" />
          Deshacer
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar aviso"
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-ink-soft transition hover:border-line-strong hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
