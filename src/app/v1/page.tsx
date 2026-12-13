import type { Metadata } from "next";
import { DemoSwitcher } from "@/components/DemoSwitcher";
import { StorefrontClient } from "@/components/store/StorefrontClient";
import { getAppState } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Burger Mood — Versión 1" };

export default async function Page() {
  const initialState = await getAppState({ includePrivate: false });
  return (
    <>
      <DemoSwitcher current="v1" />
      <StorefrontClient initialState={initialState} />
    </>
  );
}
