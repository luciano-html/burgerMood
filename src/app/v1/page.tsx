import type { Metadata } from "next";
import { DemoSwitcher } from "@/components/DemoSwitcher";
import { StorefrontClient } from "@/components/store/StorefrontClient";
import { randomHeroSticker } from "@/components/store/hero-stickers";
import { getAppState } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Burger Mood — Versión 1" };

export default async function Page() {
  const initialState = await getAppState({ includePrivate: false });
  return (
    <>
      <DemoSwitcher current="v1" />
      {/* Ilustración de la portada al azar en cada visita (la página es dinámica) */}
      <StorefrontClient initialState={initialState} heroSticker={randomHeroSticker()} />
    </>
  );
}
