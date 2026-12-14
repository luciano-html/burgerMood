import { notFound } from "next/navigation";
import { ColaPanel } from "@/components/panel/v1/ColaPanel";
import { BandejaPanel } from "@/components/panel/v2/BandejaPanel";
import { ComanderaPanel } from "@/components/panel/v3/ComanderaPanel";
import { SalonPanel } from "@/components/panel/v4/SalonPanel";
import { PlanillaPanel } from "@/components/panel/v5/PlanillaPanel";
import { DemoSwitcher, type DemoCurrent } from "@/components/DemoSwitcher";
import { getAppState } from "@/lib/repository";

export const dynamic = "force-dynamic";

const PANELS = { "1": ColaPanel, "2": BandejaPanel, "3": ComanderaPanel, "4": SalonPanel, "5": PlanillaPanel };

export default async function Page({ params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  const Panel = PANELS[version as keyof typeof PANELS];
  if (!Panel) notFound();
  // Sin pedidos ni cierres: el panel los pide recién después de validar el PIN
  const initialState = await getAppState({ includePrivate: false });
  return (
    <>
      <Panel initialState={initialState} />
      <DemoSwitcher current={`p${version}` as DemoCurrent} placement="bottom" />
    </>
  );
}
