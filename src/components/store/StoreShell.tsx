import { ThemeToggle } from "@/components/store/ThemeToggle";
import React from "react";
import { Barlow_Condensed, DM_Sans, Gloock, Sofia_Sans_Extra_Condensed, Space_Grotesk, Space_Mono, Yellowtail } from "next/font/google";
import localFont from "next/font/local";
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
// Las dos letras de las piezas del Burger Festival, solo para el titular «BURGER MOOD / la mejor del burger festival».
// ANTES DE PUBLICAR: faltan las licencias comerciales (la de Rocka & Billy es además una demo sin
// tildes, números ni puntuación: la bajada no puede llevarlos).
const heroDisplay = localFont({ src: "../../app/fonts/bunko.ttf", variable: "--font-hero" });
const heroScript = localFont({ src: "../../app/fonts/rocka-billy-demo.ttf", variable: "--font-hero-script" });
// PRUEBA: la carta de la v1 con las letras de la v2 (bloque «Carta con ancho y letras de la v2» de tienda-v1.css).
// Sin precarga: están debajo de la portada.
const cartaBody = DM_Sans({ subsets: ["latin"], variable: "--font-carta", preload: false });
const cartaDisplay = Sofia_Sans_Extra_Condensed({ subsets: ["latin"], weight: "800", variable: "--font-carta-display", preload: false });
const BRAND_FONTS = [brandPoster, brandSerif, brandScript, brandNum, heroDisplay, heroScript, cartaBody, cartaDisplay].map((f) => f.variable).join(" ");

/**
 * Raíz de cada pantalla del cliente: trae la letra de cartel y los estilos propios de la tienda.
 * Con `brand` usa las letras de la marca (versión 1); sin él, las de siempre (seguimiento y privacidad).
 */
export function StoreShell({
  children,
  className = "",
  brand = false,
  floatingToggle = true,
}: {
  children: React.ReactNode;
  className?: string;
  brand?: boolean;
  /** Falso en la tienda: ahí el botón de tema va fijo en la cabecera y en la barra de categorías. */
  floatingToggle?: boolean;
}) {
  const fonts = brand ? BRAND_FONTS : `${poster.variable} ${body.variable}`;
  return (
    <div className={`tienda min-h-screen ${fonts} ${className}`}>
      {children}
      {floatingToggle && <ThemeToggle />}
    </div>
  );
}
