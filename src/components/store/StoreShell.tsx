import { ThemeToggle } from "@/components/store/ThemeToggle";
import React from "react";
import { Barlow_Condensed, DM_Sans, Gloock, Space_Grotesk, Space_Mono, Yellowtail } from "next/font/google";
import "@/app/tienda.css";

// Las mismas letras que pedidos.capyburgers.com: Barlow Condensed en los títulos y DM Sans en el resto
const poster = Barlow_Condensed({ subsets: ["latin"], weight: "800", variable: "--font-poster" });
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body" });

// Letras de la marca (referencias/BRAND_IDENTITY): solo las usa la versión 1.
// Space Grotesk hace de cartel y de cuerpo (`--font-body` se apunta a ella en tienda-v1.css);
// Gloock (serif) los nombres, Yellowtail una palabra de acento y Space Mono los precios.
const brandPoster = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-poster" });
const brandSerif = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-serif" });
const brandScript = Yellowtail({ subsets: ["latin"], weight: "400", variable: "--font-script" });
const brandNum = Space_Mono({ subsets: ["latin"], weight: "700", variable: "--font-num" });
const BRAND_FONTS = [brandPoster, brandSerif, brandScript, brandNum].map((f) => f.variable).join(" ");

/**
 * Raíz de cada pantalla del cliente: trae la letra de cartel y los estilos propios de la tienda.
 * Con `brand` usa las letras de la marca (versión 1); sin él, las de siempre (seguimiento y privacidad).
 */
export function StoreShell({
  children,
  className = "",
  brand = false,
  hideToggleWhileVisible,
}: {
  children: React.ReactNode;
  className?: string;
  brand?: boolean;
  /** id del botón de tema de la cabecera: el flotante se esconde mientras ese se ve. */
  hideToggleWhileVisible?: string;
}) {
  const fonts = brand ? BRAND_FONTS : `${poster.variable} ${body.variable}`;
  return (
    <div className={`tienda min-h-screen ${fonts} ${className}`}>
      {children}
      <ThemeToggle hideWhileVisible={hideToggleWhileVisible} />
    </div>
  );
}
