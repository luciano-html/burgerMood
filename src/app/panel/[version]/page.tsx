import { notFound } from "next/navigation";
import { ComanderaPanel } from "@/components/panel/v3/ComanderaPanel";
import { SalonPanel } from "@/components/panel/v4/SalonPanel";
import { DemoSwitcher, type DemoCurrent } from "@/components/DemoSwitcher";
import { getAppState } from "@/lib/repository";

export const dynamic = "force-dynamic";

// «campeones» tiene su propia ruta: src/app/panel/campeones
const PANELS = { "3": ComanderaPanel, "4": SalonPanel };

export default async function Page({ params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  const Panel = PANELS[version as keyof typeof PANELS];
  if (!Panel) notFound();
  // Sin pedidos ni cierres: el panel los pide recién después de validar el PIN
  const initialState = await getAppState({ includePrivate: false });
  return (
    <>
      <Panel initialState={initialState} />
      <DemoSwitcher current={`p${version}` as DemoCurrent} />
    </>
  );
}
