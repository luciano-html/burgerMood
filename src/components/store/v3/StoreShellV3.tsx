import { ThemeToggle } from "@/components/store/ThemeToggle";
import React from "react";
import { Bebas_Neue, DM_Sans } from "next/font/google";
import "@/app/tienda-v3.css";

const body = DM_Sans({ subsets: ["latin"], variable: "--font-v3" });
const display = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-v3-display" });

export function StoreShellV3({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`tienda-v3 min-h-screen ${body.variable} ${display.variable} ${className}`}>
      {children}
      <ThemeToggle />
    </div>
  );
}
