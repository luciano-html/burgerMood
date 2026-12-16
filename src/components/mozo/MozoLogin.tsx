"use client";

import React from "react";
import Link from "next/link";
import { BurgerMoodEmblem } from "@/components/BurgerMoodEmblem";

export function MozoLogin({
  pin,
  onPin,
  error,
  locked,
  notice,
  onSubmit,
}: {
  pin: string;
  onPin: (value: string) => void;
  error: boolean;
  locked: boolean;
  notice: string | null;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <main className="mozo-top flex min-h-dvh flex-col justify-center bg-paper px-5 py-10 text-ink">
      <form onSubmit={onSubmit} className="mx-auto w-full max-w-sm">
        <div className="flex items-center gap-3">
          <BurgerMoodEmblem className="h-12 w-12 shrink-0" />
          <h1 className="mood-name text-[1.875rem]">Salón</h1>
        </div>
        {notice && (
          <p role="status" className="mood-note mt-5 text-base">
            {notice}
          </p>
        )}
        <label htmlFor="mozo-pin" className="mt-6 block text-base font-bold">
          Tu PIN
        </label>
        <input
          id="mozo-pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          value={pin}
          onChange={(e) => onPin(e.target.value)}
          aria-invalid={error}
          aria-describedby={error || locked ? "mozo-pin-error" : undefined}
          className="mood-field mt-1.5 min-h-14 text-center font-mono text-2xl tracking-[0.3em]"
        />
        {(error || locked) && (
          <p id="mozo-pin-error" role="alert" className="mt-2 text-sm font-semibold text-danger">
            {locked ? "Demasiados intentos. Probá de nuevo en 15 minutos." : "PIN incorrecto. Probá de nuevo."}
          </p>
        )}
        <button type="submit" className="mood-btn mt-5 min-h-14 w-full text-lg">
          Entrar
        </button>
        <p className="mt-6 text-center text-sm text-ink-soft">
          ¿Sos el dueño o la caja?{" "}
          <Link href="/admin" className="font-bold text-orange-deep underline underline-offset-4">
            Ir al panel
          </Link>
        </p>
      </form>
    </main>
  );
}
