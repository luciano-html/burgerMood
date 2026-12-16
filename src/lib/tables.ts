/**
 * Mesas del salón: abrir la cuenta, cargar rondas, marcarlas servidas, pedir la cuenta y cobrar.
 *
 * Reglas (ver docs/ADAPTACION_burgerMood.md §2 y §3):
 * - Una sola cuenta activa por mesa (la base lo garantiza con un índice único parcial).
 * - Cada ronda es un `Order` con `source: "table"`: reutiliza precios del servidor, agregados,
 *   comanda, kanban de cocina e insumos. Va directo a "En preparación" (el mozo ya confirmó).
 * - El total de la cuenta es la suma de sus rondas no anuladas. Se congela al cobrar.
 * - Se cobra con uno o más pagos y la suma tiene que dar EXACTAMENTE el total.
 * - Ningún estado avanza solo por tiempo.
 */
import crypto from "node:crypto";
import {
  createOrder,
  getAppState,
  getTableSession,
  insertTableSession,
  listTableSessionRounds,
  updateOrderFields,
  updateTableSession,
  type CreateOrderInput,
} from "@/lib/repository";
import { formatSessionCode, isSessionActive, sanitizePayments } from "@/lib/tables-config";
import type { Order, StaffActor, TablePayment, TableSession, TableSessionStatus } from "@/types/domain";

const ACTIVE: TableSessionStatus[] = ["open", "bill_requested"];

export interface TableSessionDetail {
  session: TableSession;
  rounds: Order[];
  /** Suma de las rondas no anuladas (mientras está abierta) o la foto del cobro (cerrada). */
  total: number;
  /** Rondas que siguen en cocina. */
  pending_rounds: number;
}

function liveRounds(rounds: Order[]): Order[] {
  return rounds.filter((r) => r.status !== "cancelled");
}

export function computeTableTotal(rounds: Order[]): number {
  return liveRounds(rounds).reduce((sum, r) => sum + (Number(r.total) || 0), 0);
}

function withHistory(session: TableSession, status: TableSessionStatus, at: string) {
  return [...(session.status_history ?? []), { status, at }];
}

async function requireSession(id: string): Promise<TableSession> {
  const session = await getTableSession(id);
  if (!session) throw new Error("No se encontró la cuenta de la mesa.");
  return session;
}

async function requireActiveSession(id: string): Promise<TableSession> {
  const session = await requireSession(id);
  if (!isSessionActive(session)) throw new Error("La cuenta de esa mesa ya está cerrada.");
  return session;
}

export async function getTableSessionDetail(id: string): Promise<TableSessionDetail> {
  const session = await requireSession(id);
  const rounds = await listTableSessionRounds(session.id);
  return {
    session,
    rounds,
    total: isSessionActive(session) ? computeTableTotal(rounds) : session.total,
    pending_rounds: rounds.filter((r) => r.status === "preparing").length,
  };
}

/** Sin sesión identificada (no debería pasar: las rutas exigen sesión), queda como "Dueño". */
const UNKNOWN_ACTOR: StaffActor = { id: null, name: "Dueño" };

export async function openTableSession(
  input: { table_id: string; guests?: number },
  actor: StaffActor = UNKNOWN_ACTOR
): Promise<TableSession> {
  const { settings } = await getAppState();
  const table = settings.tables.find((t) => t.id === input.table_id);
  if (!table || !table.is_active) throw new Error("Esa mesa no existe o está desactivada.");
  const guests = Math.max(1, Math.min(40, Math.floor(Number(input.guests) || 1)));
  const now = new Date().toISOString();

  return insertTableSession((n) => ({
    id: crypto.randomUUID(),
    code: formatSessionCode(table.code, n),
    table_id: table.id,
    table_name: table.name,
    status: "open",
    guests,
    // Cambia en cada cuenta: un QR fotografiado en otra visita no sirve (QR de autopedido, a futuro).
    token: crypto.randomBytes(12).toString("hex"),
    payments: [],
    subtotal: 0,
    total: 0,
    status_history: [{ status: "open", at: now }],
    opened_at: now,
    closed_at: null,
    closure_id: null,
    opened_by_id: actor.id,
    opened_by_name: actor.name,
    closed_by_id: null,
    closed_by_name: null,
    created_at: now,
    updated_at: now,
  }));
}

/** Carga una ronda en la mesa. Si la mesa había pedido la cuenta, vuelve a "abierta". */
export async function addTableRound(
  sessionId: string,
  items: CreateOrderInput["items"],
  actor: StaffActor = UNKNOWN_ACTOR
): Promise<{ round: Order; session: TableSession }> {
  const session = await requireActiveSession(sessionId);
  const rounds = await listTableSessionRounds(session.id);
  const round = await createOrder({
    source: "table",
    table_session_id: session.id,
    round_number: rounds.length + 1,
    waiter_id: actor.id,
    waiter_name: actor.name,
    customer_name: session.table_name,
    customer_phone: "",
    fulfillment_type: "dine_in",
    payment_method: "cash",
    items,
  });

  let current = session;
  if (session.status === "bill_requested") {
    const now = new Date().toISOString();
    current =
      (await updateTableSession(session.id, ["bill_requested"], {
        status: "open",
        status_history: withHistory(session, "open", now),
      })) ?? session;
  }
  return { round, session: current };
}

async function requireRound(session: TableSession, code: string): Promise<Order> {
  const rounds = await listTableSessionRounds(session.id);
  const round = rounds.find((r) => r.code.toUpperCase() === code.trim().toUpperCase());
  if (!round) throw new Error("Esa ronda no pertenece a esta mesa.");
  return round;
}

export async function markRoundServed(sessionId: string, code: string): Promise<Order> {
  const session = await requireActiveSession(sessionId);
  const round = await requireRound(session, code);
  if (round.status === "cancelled") throw new Error("La ronda está anulada.");
  if (round.status === "served") return round;
  const updated = await updateOrderFields(round.code, { status: "served" });
  if (!updated) throw new Error("No se pudo actualizar la ronda.");
  return updated;
}

/** Anula una ronda cargada por error (no se borra: queda en el historial y deja de sumar). */
export async function cancelTableRound(sessionId: string, code: string): Promise<Order> {
  const session = await requireActiveSession(sessionId);
  const round = await requireRound(session, code);
  if (round.status === "cancelled") return round;
  const updated = await updateOrderFields(round.code, { status: "cancelled" });
  if (!updated) throw new Error("No se pudo anular la ronda.");
  return updated;
}

export async function requestTableBill(sessionId: string): Promise<TableSession> {
  const session = await requireActiveSession(sessionId);
  if (session.status === "bill_requested") return session;
  const now = new Date().toISOString();
  const updated = await updateTableSession(session.id, ["open"], {
    status: "bill_requested",
    status_history: withHistory(session, "bill_requested", now),
  });
  if (!updated) throw new Error("La cuenta cambió mientras tanto. Actualizá y probá de nuevo.");
  return updated;
}

/**
 * Cobra y cierra la mesa. Los pagos tienen que sumar exactamente el total de las rondas no anuladas,
 * y no puede quedar ninguna ronda en cocina (se marca servida o se anula antes).
 */
export async function closeTableSession(
  sessionId: string,
  rawPayments: unknown,
  actor: StaffActor = UNKNOWN_ACTOR
): Promise<TableSessionDetail> {
  const session = await requireActiveSession(sessionId);
  const rounds = await listTableSessionRounds(session.id);
  const live = liveRounds(rounds);
  if (live.length === 0) {
    throw new Error("La mesa no tiene rondas para cobrar. Si se fueron sin pedir, liberá la mesa.");
  }
  if (live.some((r) => r.status === "preparing")) {
    throw new Error("Hay rondas en cocina: marcalas como servidas (o anulalas) antes de cobrar.");
  }

  const total = computeTableTotal(rounds);
  const payments: TablePayment[] = sanitizePayments(rawPayments);
  if (payments.length === 0) throw new Error("Cargá al menos un pago.");
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  if (paid !== total) {
    const diff = total - paid;
    throw new Error(
      diff > 0
        ? `Faltan $${diff.toLocaleString("es-AR")} para llegar al total de la mesa.`
        : `Los pagos superan el total de la mesa por $${(-diff).toLocaleString("es-AR")}.`
    );
  }

  const now = new Date().toISOString();
  // Solo se cierra si sigue activa: evita cobrar dos veces la misma mesa desde dos celulares.
  const closed = await updateTableSession(session.id, ACTIVE, {
    status: "closed",
    payments,
    subtotal: total,
    total,
    closed_at: now,
    closed_by_id: actor.id,
    closed_by_name: actor.name,
    status_history: withHistory(session, "closed", now),
  });
  if (!closed) throw new Error("Esa mesa ya se cobró desde otro dispositivo.");
  return { session: closed, rounds, total, pending_rounds: 0 };
}

/** Libera una mesa abierta por error (sin rondas vigentes). */
export async function cancelTableSession(sessionId: string): Promise<TableSession> {
  const session = await requireActiveSession(sessionId);
  const rounds = await listTableSessionRounds(session.id);
  if (liveRounds(rounds).length > 0) {
    throw new Error("La mesa tiene rondas cargadas: anulalas o cobrá la cuenta.");
  }
  const now = new Date().toISOString();
  const updated = await updateTableSession(session.id, ACTIVE, {
    status: "cancelled",
    closed_at: now,
    status_history: withHistory(session, "cancelled", now),
  });
  if (!updated) throw new Error("La cuenta cambió mientras tanto. Actualizá y probá de nuevo.");
  return updated;
}

/** Pasa la cuenta a otra mesa libre (el código de la cuenta no cambia). */
export async function moveTableSession(sessionId: string, tableId: string): Promise<TableSession> {
  const session = await requireActiveSession(sessionId);
  const { settings } = await getAppState();
  const target = settings.tables.find((t) => t.id === tableId);
  if (!target || !target.is_active) throw new Error("La mesa de destino no existe o está desactivada.");
  if (target.id === session.table_id) return session;
  const updated = await updateTableSession(session.id, ACTIVE, {
    table_id: target.id,
    table_name: target.name,
  });
  if (!updated) throw new Error("La cuenta cambió mientras tanto. Actualizá y probá de nuevo.");
  return updated;
}
