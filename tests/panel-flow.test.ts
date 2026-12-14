import { describe, expect, it, vi } from "vitest";
import { getFlow, stageOf } from "@/components/panel/shared/flow";
import type { PanelOrders } from "@/components/admin/hooks/usePanelOrders";
import type { Order } from "@/types/domain";

const order = (patch: Partial<Order>) =>
  ({
    code: "BM-001",
    status: "pending_wsp",
    wsp_confirmed: false,
    fulfillment_type: "pickup",
    delivery_fee: 0,
    customer_phone: "3425550000",
    source: "web",
    ...patch,
  }) as Order;

const actions = () =>
  ({ handleOrderStatus: vi.fn(), handleServeRound: vi.fn(), handleConfirmSaleAndSendLink: vi.fn() }) as unknown as PanelOrders;

describe("reglas del panel rediseñado", () => {
  it("delivery sin envío fijado no deja avisar al cliente", () => {
    const flow = getFlow(order({ fulfillment_type: "delivery" }), actions(), false);
    expect(flow.needsShipping).toBe(true);
    expect(flow.next).toBeUndefined();
  });

  it("un retiro nunca pasa por reparto", () => {
    const orders = actions();
    const flow = getFlow(order({ status: "preparing" }), orders, false);
    flow.next?.run();
    flow.quick?.run();
    expect(orders.handleOrderStatus).toHaveBeenNthCalledWith(1, "BM-001", "ready_pickup");
    expect(orders.handleOrderStatus).toHaveBeenNthCalledWith(2, "BM-001", "completed");
    expect(stageOf(order({ status: "delivering" }))).toBe("ready");
  });

  it("delivery de la plancha va a reparto y la ronda de mesa se sirve", () => {
    const orders = actions();
    getFlow(order({ status: "preparing", fulfillment_type: "delivery", delivery_fee: 2000 }), orders, false).next?.run();
    expect(orders.handleOrderStatus).toHaveBeenCalledWith("BM-001", "delivering");
    getFlow(order({ status: "preparing", source: "table" }), orders, false).next?.run();
    expect(orders.handleServeRound).toHaveBeenCalled();
  });

  it("el mozo no tiene ninguna acción", () => {
    const flow = getFlow(order({ status: "preparing" }), actions(), true);
    expect([flow.next, flow.quick, flow.back]).toEqual([undefined, undefined, undefined]);
  });
});
