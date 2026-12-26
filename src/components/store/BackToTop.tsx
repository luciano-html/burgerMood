"use client";

import React, { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

/**
 * «Subir arriba»: entra deslizándose desde abajo, en la esquina inferior derecha, al pasar la primera pantalla.
 * En celular «Ver mi pedido» ocupa todo el ancho: con el carrito activo el botón se apoya encima.
 */
export function BackToTop({ aboveCart }: { aboveCart: boolean }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    // Con el mismo valor React no vuelve a dibujar: solo cambia al cruzar el límite
    const update = () => setShown(window.scrollY > window.innerHeight * 0.9);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label="Subir arriba"
      title="Subir arriba"
      data-shown={shown || undefined}
      data-above-cart={aboveCart || undefined}
      onClick={() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
      }}
      className="subir-btn fixed right-4 z-[28] flex h-12 w-12 items-center justify-center rounded-full border border-line-strong bg-surface text-ink shadow-float"
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
