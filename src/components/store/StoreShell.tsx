import React from "react";
import { Lilita_One } from "next/font/google";
import "@/app/tienda.css";

const poster = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--font-poster" });

/** Raíz de cada pantalla del cliente: trae la letra de cartel y los estilos propios de la tienda. */
export function StoreShell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`tienda min-h-screen ${poster.variable} ${className}`}>{children}</div>;
}
