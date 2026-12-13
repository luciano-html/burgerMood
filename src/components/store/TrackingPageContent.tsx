import Link from "next/link";
import { cookies } from "next/headers";
import { OrderTrackingClient } from "@/components/store/OrderTrackingClient";
import { StoreShell } from "@/components/store/StoreShell";
import { StoreShellV2 } from "@/components/store/v2/StoreShellV2";
import { TrackingV2 } from "@/components/store/v2/TrackingV2";
import { StoreShellV3 } from "@/components/store/v3/StoreShellV3";
import { TrackingV3 } from "@/components/store/v3/TrackingV3";
import { DEMO_COOKIE, demoHome, parseDemoVersion, type DemoVersion } from "@/lib/demo-version";
import { getAppState, getOrderByCode } from "@/lib/repository";
import { matchesTrackingToken } from "@/lib/security";
import { isTrackingExpired, shortTrackingKey } from "@/lib/site";

function TrackingMessage({ version, title, body }: { version: DemoVersion; title: string; body: string }) {
  const Shell = { v1: StoreShell, v2: StoreShellV2, v3: StoreShellV3 }[version];
  const titleClass = { v1: "poster", v2: "v2-display", v3: "v3-display" }[version];
  return (
    <Shell>
      <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className={`${titleClass} text-[2.5rem] leading-none`}>{title}</h1>
        <p className="mt-3 max-w-sm text-ink-soft">{body}</p>
        <Link href={demoHome(version)} className="mood-btn mt-5">
          Volver a la carta
        </Link>
      </main>
    </Shell>
  );
}

/** Contenido de `/p/[code]/[key]` y del link viejo `/p/[code]?k=`. */
export async function TrackingPageContent({ code, token }: { code: string; token: string }) {
  const version = parseDemoVersion((await cookies()).get(DEMO_COOKIE)?.value);
  const [foundOrder, state] = await Promise.all([
    getOrderByCode(code),
    getAppState({ includePrivate: false }),
  ]);
  // El link incluye un token aleatorio: el código #CB-XXX solo no alcanza
  const order = foundOrder && matchesTrackingToken(token, foundOrder.id) ? foundOrder : null;

  if (!order) {
    return (
      <TrackingMessage
        version={version}
        title="Pedido no encontrado"
        body={`No encontramos ningún pedido con el código #${code}.`}
      />
    );
  }

  if (isTrackingExpired(order)) {
    return (
      <TrackingMessage
        version={version}
        title="Este link ya venció"
        body={`El pedido #${order.code} ya fue entregado. Por tu privacidad, el seguimiento deja de estar disponible 4 horas después. ¡Gracias por elegirnos!`}
      />
    );
  }

  const Tracking = { v1: OrderTrackingClient, v2: TrackingV2, v3: TrackingV3 }[version];
  return (
    <Tracking
      initialOrder={order}
      trackingToken={shortTrackingKey(order.id)}
      whatsappNumber={state.settings.whatsapp_number}
      transferAlias={state.settings.transfer_alias}
      pickupAddress={state.settings.pickup_address}
    />
  );
}

