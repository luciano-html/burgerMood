import Link from "next/link";
import { OrderTrackingClient } from "@/components/store/OrderTrackingClient";
import { getAppState, getOrderByCode } from "@/lib/repository";
import { matchesTrackingToken } from "@/lib/security";
import { isTrackingExpired, shortTrackingKey } from "@/lib/site";

function TrackingMessage({ title, body }: { title: string; body: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <h1 className="mood-name text-[1.875rem]">{title}</h1>
      <p className="mt-2 max-w-sm text-ink-soft">{body}</p>
      <Link href="/" className="mood-btn mt-5">
        Volver a la carta
      </Link>
    </main>
  );
}

/** Contenido de `/p/[code]/[key]` y del link viejo `/p/[code]?k=`. */
export async function TrackingPageContent({ code, token }: { code: string; token: string }) {
  const [foundOrder, state] = await Promise.all([
    getOrderByCode(code),
    getAppState({ includePrivate: false }),
  ]);
  // El link incluye un token aleatorio: el código #CB-XXX solo no alcanza
  const order = foundOrder && matchesTrackingToken(token, foundOrder.id) ? foundOrder : null;

  if (!order) {
    return (
      <TrackingMessage
        title="Pedido no encontrado"
        body={`No encontramos ningún pedido con el código #${code}.`}
      />
    );
  }

  if (isTrackingExpired(order)) {
    return (
      <TrackingMessage
        title="Este link ya venció"
        body={`El pedido #${order.code} ya fue entregado. Por tu privacidad, el seguimiento deja de estar disponible 4 horas después. ¡Gracias por elegirnos!`}
      />
    );
  }

  return (
    <OrderTrackingClient
      initialOrder={order}
      trackingToken={shortTrackingKey(order.id)}
      whatsappNumber={state.settings.whatsapp_number}
      transferAlias={state.settings.transfer_alias}
      pickupAddress={state.settings.pickup_address}
    />
  );
}

