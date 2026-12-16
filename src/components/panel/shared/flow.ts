import { Bike, CheckCircle2, ChefHat, MessageCircle, PackageCheck, ThumbsUp } from "lucide-react";
import { isShippingPending } from "@/components/admin/hooks/useOrderActions";
import type { PanelOrders } from "@/components/admin/hooks/usePanelOrders";
import type { Order } from "@/types/domain";

/** Etapa de un pedido, tal como la nombran las cuatro versiones. */
export type Stage = "reply" | "confirmed" | "kitchen" | "road" | "ready" | "done";

export const STAGES: Record<Stage, { label: string; short: string; tone: string; dot: string; line: string; icon: typeof ChefHat }> = {
  reply: { label: "Para contestar", short: "Contestar", tone: "bg-amber text-ink", dot: "bg-amber", line: "#ffc23d", icon: MessageCircle },
  confirmed: { label: "Listos para cocina", short: "Listos", tone: "bg-[#5b3fd6] text-white", dot: "bg-[#5b3fd6]", line: "#5b3fd6", icon: ThumbsUp },
  kitchen: { label: "En plancha", short: "Plancha", tone: "bg-orange text-ink", dot: "bg-orange", line: "#ff5426", icon: ChefHat },
  road: { label: "En reparto", short: "Reparto", tone: "bg-[#2563eb] text-white", dot: "bg-[#2563eb]", line: "#2563eb", icon: Bike },
  ready: { label: "Para retirar", short: "Retirar", tone: "bg-[#087a5e] text-white", dot: "bg-[#087a5e]", line: "#087a5e", icon: PackageCheck },
  done: { label: "Entregados", short: "Entregados", tone: "bg-[#d6ccbf] text-ink", dot: "bg-voided", line: "#8c7b68", icon: CheckCircle2 },
};

/** De lo que más apura a lo que menos. */
export const STAGE_ORDER: Stage[] = ["reply", "confirmed", "ready", "kitchen", "road", "done"];

export function stageOf(order: Order): Stage {
  if (order.status === "pending_wsp") return order.wsp_confirmed ? "confirmed" : "reply";
  if (order.status === "preparing") return "kitchen";
  if (order.status === "delivering" || order.status === "ready_pickup") {
    return order.fulfillment_type === "delivery" ? "road" : "ready";
  }
  return "done";
}

/** Los pedidos abiertos del tablero (ya filtrados por la búsqueda), cada etapa en orden de llegada. */
export function openOrders(orders: PanelOrders): Order[] {
  return [
    ...orders.pendingOrders,
    ...orders.preparingOrders,
    ...orders.deliveringOrders,
    ...orders.readyPickupOrders,
    ...orders.completedOrders,
  ];
}

export function byUrgency(list: Order[]): Order[] {
  return [...list].sort(
    (a, b) =>
      STAGE_ORDER.indexOf(stageOf(a)) - STAGE_ORDER.indexOf(stageOf(b)) ||
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

export interface Step {
  label: string;
  run: () => void;
  /** Color del botón: el de la etapa a la que manda el pedido. */
  tone?: string;
}

/** Botones del próximo paso, cada uno con el color de su destino (texto con contraste AA). */
const ACTION = {
  confirm: "bg-[#5b3fd6] text-white hover:bg-[#4a31b8]",
  kitchen: "bg-orange text-ink hover:bg-orange-hover",
  road: "bg-[#2563eb] text-white hover:bg-[#1d4fc4]",
  pickup: "bg-[#087a5e] text-white hover:bg-[#06664e]",
  done: "bg-ink text-surface hover:bg-ink-soft",
};

export interface Flow {
  stage: Stage;
  /** El próximo paso. Sin `run` propio cuando primero hay que elegir la zona en el detalle. */
  next?: Step;
  needsShipping: boolean;
  /** Atajo (retiro que se entrega en el momento). */
  quick?: Step;
  back?: Step;
}

/** Las reglas del tablero en un solo lugar: retiro nunca va a reparto y el envío se fija antes de avisar. */
export function getFlow(order: Order, orders: PanelOrders, readOnly: boolean): Flow {
  const stage = stageOf(order);
  const flow: Flow = { stage, needsShipping: false };
  if (readOnly) return flow;
  const to = (status: Order["status"]) => () => void orders.handleOrderStatus(order.code, status);

  switch (stage) {
    case "reply":
      flow.needsShipping = isShippingPending(order);
      if (!flow.needsShipping) {
        flow.next = {
          label: "Confirmar pedido",
          run: () => orders.handleConfirmSaleAndSendLink(order),
          tone: ACTION.confirm,
        };
      }
      break;
    case "confirmed":
      flow.next = { label: "Mandar a cocina", run: to("preparing"), tone: ACTION.kitchen };
      break;
    case "kitchen":
      if (order.source === "table") {
        flow.next = { label: "Marcar servida", run: () => void orders.handleServeRound(order), tone: ACTION.done };
        break;
      }
      flow.back = { label: "Volver a pendientes", run: to("pending_wsp") };
      if (order.fulfillment_type === "delivery") {
        flow.next = { label: "Mandar a reparto", run: to("delivering"), tone: ACTION.road };
      } else {
        flow.next = { label: "Dejar para retirar", run: to("ready_pickup"), tone: ACTION.pickup };
        flow.quick = { label: "Marcar entregado", run: to("completed") };
      }
      break;
    case "road":
    case "ready":
      flow.next = { label: "Marcar entregado", run: to("completed"), tone: ACTION.done };
      flow.back = { label: "Volver a la plancha", run: to("preparing") };
      break;
    case "done":
      flow.back = {
        label: order.fulfillment_type === "pickup" ? "Volver a por retirar" : "Volver a reparto",
        run: to(order.fulfillment_type === "pickup" ? "ready_pickup" : "delivering"),
      };
  }
  return flow;
}
