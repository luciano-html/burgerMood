import { ThemeToggle } from "@/components/store/ThemeToggle";
import React from "react";
import { DM_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import "@/app/tienda-v2.css";

const body = DM_Sans({ subsets: ["latin"], variable: "--font-v2" });
const display = Sofia_Sans_Extra_Condensed({ subsets: ["latin"], weight: "800", variable: "--font-v2-display" });

export function StoreShellV2({
  children,
  className = "",
  floatingToggle = true,
}: {
  children: React.ReactNode;
  className?: string;
  /** Falso en la tienda: ahí el botón de tema va en la cabecera fija. */
  floatingToggle?: boolean;
}) {
  return (
    <div className={`tienda-v2 min-h-screen ${body.variable} ${display.variable} ${className}`}>
      {children}
      {floatingToggle && <ThemeToggle />}
    </div>
  );
}
