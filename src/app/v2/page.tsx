import type { Metadata } from "next";
import { DemoSwitcher } from "@/components/DemoSwitcher";
import { StorefrontV2 } from "@/components/store/v2/StorefrontV2";
import { getAppState } from "@/lib/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Burger Mood — Versión 2" };

export default async function Page() {
  const initialState = await getAppState({ includePrivate: false });
  return (
    <>
      <DemoSwitcher current="v2" />
      <StorefrontV2 initialState={initialState} />
    </>
  );
}
