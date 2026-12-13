import type { Metadata } from "next";
import { DemoSwitcher } from "@/components/DemoSwitcher";
import { StorefrontV3 } from "@/components/store/v3/StorefrontV3";
import { getAppState } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Burger Mood — Versión 3" };

export default async function Page() {
  const initialState = await getAppState({ includePrivate: false });
  return (
    <>
      <DemoSwitcher current="v3" />
      <StorefrontV3 initialState={initialState} />
    </>
  );
}
