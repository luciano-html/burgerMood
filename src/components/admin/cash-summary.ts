import { isSessionActive } from "@/lib/tables-config";
import type { Order, PaymentMethod, TableSession } from "@/types/domain";

/**
 * Lo que entraría hoy en el cierre: pedidos entregados sin cerrar y cuentas de mesa ya cobradas.
 * Es una vista previa: los montos que quedan guardados los calcula el servidor.
 */
export function openCashSummary(orders: Order[], sessions: TableSession[]) {
  const openOrders = orders.filter((o) => o.status === "completed" && !o.closure_id && o.source !== "table");
  const paidTables = sessions.filter((s) => s.status === "closed" && !s.closure_id);
  const paidIds = new Set(paidTables.map((s) => s.id));
  const tableRounds = orders.filter(
    (o) => o.table_session_id && paidIds.has(o.table_session_id) && o.status !== "cancelled"
  );

  const byMethod: Record<PaymentMethod, number> = { cash: 0, transfer: 0, card: 0 };
  for (const order of openOrders) byMethod[order.payment_method] += order.total;
  for (const session of paidTables) {
    for (const payment of session.payments ?? []) byMethod[payment.method] += payment.amount;
  }

  return {
    openOrders,
    paidTables,
    /** Pedidos y rondas vendidas: de acá salen insumos y detalle. */
    sold: [...openOrders, ...tableRounds],
    openTables: sessions.filter(isSessionActive),
    count: openOrders.length + paidTables.length,
    total: openOrders.reduce((s, o) => s + o.total, 0) + paidTables.reduce((s, t) => s + t.total, 0),
    deliveryFees: openOrders.reduce((s, o) => s + (o.delivery_fee || 0), 0),
    byMethod,
  };
}

export type OpenCashSummary = ReturnType<typeof openCashSummary>;
