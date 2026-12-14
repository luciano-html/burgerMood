import React from "react";

/** Cinta decorativa con los nombres de las burgers. La carta real está debajo. */
export function Ticker({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  const half = (
    <ul className="flex shrink-0 items-center">
      {names.map((name) => (
        <li key={name} className="flex items-center">
          <span className="poster whitespace-nowrap px-5 text-2xl">{name}</span>
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" focusable="false">
            <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" />
          </svg>
        </li>
      ))}
    </ul>
  );
  // Sin alto propio: monta sobre la portada y la carta, por delante de las dos (bajo el carrito, z-30).
  // El corte entre portada y carta es recto y la cinta va inclinada: los dos rellenos giran con el mismo
  // ángulo para que arriba de la cinta todo sea crema y abajo todo sea oscuro (sin cuñas a los costados).
  return (
    <div aria-hidden="true" className="pointer-events-none relative z-[25] h-0 overflow-x-clip">
      {/* Crema: tapa lo oscuro de la carta que asoma por encima de la cinta (lado derecho) */}
      <div className="absolute inset-x-0 top-0 h-20 overflow-hidden">
        <div className="cinta-giro absolute inset-x-0 top-0 h-0">
          <div className="absolute -inset-x-[10%] bottom-0 h-20 bg-paper" />
        </div>
      </div>
      {/* Oscuro: tapa lo crema de la portada que asoma por debajo de la cinta (lado izquierdo) */}
      <div className="absolute inset-x-0 bottom-0 h-20 overflow-hidden">
        <div className="cinta-giro absolute inset-x-0 bottom-0 h-0">
          <div className="absolute -inset-x-[10%] top-0 h-20 bg-carta dark:bg-night" />
        </div>
      </div>
      <div className="absolute inset-x-0 top-0 -translate-y-1/2">
        <div className="cinta relative">
          <div className="overflow-hidden bg-orange py-2.5 text-ink">
            <div className="cinta-pista">
              {half}
              {half}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
