import React from "react";

/** Sello de la marca para espacios chicos: «bm» en tinta sobre el naranja del logo. */
export function BurgerMoodEmblem({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill="#ff5426" />
      <text
        x="32"
        y="42"
        textAnchor="middle"
        fontSize="29"
        fill="#1d1d1b"
        style={{ fontFamily: "var(--font-word), Georgia, serif" }}
      >
        b·m
      </text>
    </svg>
  );
}

/** Logotipo en texto: `burger·mood`. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`whitespace-nowrap font-word leading-none tracking-[-0.01em] ${className}`}>
      burger<span aria-hidden="true">·</span>
      <span className="sr-only"> </span>mood
    </span>
  );
}
