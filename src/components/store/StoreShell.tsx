import { ThemeToggle } from "@/components/store/ThemeToggle";
import React from "react";
import { Barlow_Condensed, DM_Sans } from "next/font/google";
import "@/app/tienda.css";

// Las mismas letras que pedidos.capyburgers.com: Barlow Condensed en los títulos y DM Sans en el resto
const poster = Barlow_Condensed({ subsets: ["latin"], weight: "800", variable: "--font-poster" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body" });

/** Raíz de cada pantalla del cliente: trae la letra de cartel y los estilos propios de la tienda. */
export function StoreShell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`tienda min-h-screen ${poster.variable} ${body.variable} ${className}`}>
      {children}
      <ThemeToggle />
    </div>
  );
}
