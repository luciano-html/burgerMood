import type { Metadata, Viewport } from "next";
import { DemoSwitcher } from "@/components/DemoSwitcher";
import { MozoApp } from "@/components/mozo/MozoApp";
import { getAppState } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Burger Mood · Salón",
  description: "Mesas del salón para el mozo.",
  manifest: "/mozo.webmanifest",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Salón", statusBarStyle: "default" },
  icons: { icon: "/icon-mozo.svg", apple: "/icon-mozo.svg" },
};

export const viewport: Viewport = {
  themeColor: "#fbf4e9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function MozoPage() {
  // Sin pedidos ni mesas: llegan recién después de validar el PIN
  const initialState = await getAppState({ includePrivate: false });
  return (
    <>
      <MozoApp initialState={initialState} />
      <DemoSwitcher current="mozo" />
    </>
  );
}
