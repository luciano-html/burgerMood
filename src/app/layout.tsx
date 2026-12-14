import type { Metadata, Viewport } from "next";
import { Archivo, Noto_Serif_Display, Young_Serif } from "next/font/google";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "./globals.css";
import "./tema.css";
import { THEME_SCRIPT } from "@/lib/theme";

const word = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-word" });
const name = Noto_Serif_Display({ subsets: ["latin"], axes: ["wdth"], variable: "--font-name" });
const body = Archivo({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Burger Mood — Pedidos online · Santo Tomé",
  description:
    "Pedí las hamburguesas de Burger Mood en Santo Tomé, Santa Fe, y mandá tu pedido armado directo por WhatsApp.",
  icons: {
    icon: "/icon-cliente.svg",
    shortcut: "/icon-cliente.svg",
    apple: "/icon-cliente.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf4e9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR" data-scroll-behavior="smooth" className={`${word.variable} ${name.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
