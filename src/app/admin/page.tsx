import type { Metadata } from "next";
import { getAppState } from "@/lib/repository";
import { AdminClient } from "@/components/admin/AdminClient";
import { DemoSwitcher } from "@/components/DemoSwitcher";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gestión · Burger Mood",
  description: "Consola operativa de pedidos, mostrador, carta y caja de Burger Mood.",
  icons: {
    icon: "/icon-gestor.svg",
    shortcut: "/icon-gestor.svg",
    apple: "/icon-gestor.svg",
  },
};

export default async function AdminPage() {
  // Sin pedidos ni cierres: el panel los pide recién después de validar el PIN
  const initialState = await getAppState({ includePrivate: false });
  return (
    <>
      <AdminClient initialState={initialState} />
      <DemoSwitcher current="padmin" />
    </>
  );
}
