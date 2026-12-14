import { Bike, CheckCircle2, ChefHat, MessageCircle, PackageCheck, ThumbsUp } from "lucide-react";
import { isShippingPending } from "@/components/admin/hooks/useOrderActions";
import type { PanelOrders } from "@/components/admin/hooks/usePanelOrders";
import type { Order } from "@/types/domain";

/** Etapa de un pedido, tal como la nombran las cinco versiones. */
export type Stage = "reply" | "confirmed" | "kitchen" | "road" | "ready" | "done";

export const STAGES: Record<Stage, { label: string; short: string; tone: string; dot: string; line: string; icon: typeof ChefHat }> = {
  reply: { label: "Para contestar", short: "Contestar", tone: "bg-warn-tint text-warn", dot: "bg-amber", line: "#e0a100", icon: MessageCircle },
  confirmed: { label: "Listos para cocina", short: "Confirmados", tone: "bg-done-tint text-done", dot: "bg-done", line: "#45368f", icon: ThumbsUp },
  kitchen: { label: "En la plancha", short: "Plancha", tone: "bg-orange-tint text-orange-deep", dot: "bg-orange", line: "#ff5a1f", icon: ChefHat },
  road: { label: "En reparto", short: "Reparto", tone: "bg-info-tint text-info", dot: "bg-info", line: "#1f4c8f", icon: Bike },
  ready: { label: "Por retirar", short: "Retiro", tone: "bg-petrol-tint text-petrol", dot: "bg-petrol", line: "#0b8a6b", icon: PackageCheck },
  done: { label: "Entregados", short: "Entregados", tone: "bg-voided-tint text-voided", dot: "bg-voided", line: "#8c7b68", icon: CheckCircle2 },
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
}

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
          label: order.customer_phone.trim() ? "Enviar seguimiento" : "Marcar confirmada",
          run: () => orders.handleConfirmSaleAndSendLink(order),
        };
      }
      break;
    case "confirmed":
      flow.next = { label: "Confirmar a cocina", run: to("preparing") };
      break;
    case "kitchen":
      if (order.source === "table") {
        flow.next = { label: "Servida", run: () => void orders.handleServeRound(order) };
        break;
      }
      flow.back = { label: "Volver a pendientes", run: to("pending_wsp") };
      if (order.fulfillment_type === "delivery") {
        flow.next = { label: "Enviar a reparto", run: to("delivering") };
      } else {
        flow.next = { label: "Por entregar", run: to("ready_pickup") };
        flow.quick = { label: "Ya entregado", run: to("completed") };
      }
      break;
    case "road":
    case "ready":
      flow.next = { label: "Marcar entregado", run: to("completed") };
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
