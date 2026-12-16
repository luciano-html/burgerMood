import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/admin-auth";
import type { CreateOrderInput } from "@/lib/repository";
import { publicErrorMessage, sanitizeText } from "@/lib/security";
import {
  addTableRound,
  cancelTableRound,
  cancelTableSession,
  closeTableSession,
  getTableSessionDetail,
  markRoundServed,
  moveTableSession,
  requestTableBill,
} from "@/lib/tables";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Detalle de una cuenta de mesa: rondas, total y rondas en cocina. Dueño o mozo. */
export async function GET(request: Request, ctx: Ctx) {
  const { denied } = await requireStaff(request);
  if (denied) return denied;
  try {
    const { id } = await ctx.params;
    return NextResponse.json(await getTableSessionDetail(id));
  } catch (error) {
    return NextResponse.json(
      { error: publicErrorMessage(error, "No se pudo leer la mesa") },
      { status: 404 }
    );
  }
}

/**
 * Acciones sobre la cuenta (dueño o mozo). Body: `{ action, ... }`
 * - `add_round`      `{ items }`        → carga una ronda (precios del servidor)
 * - `serve_round`    `{ code }`         → la ronda salió de cocina
 * - `cancel_round`   `{ code }`         → anula una ronda cargada por error
 * - `request_bill`                      → la mesa pidió la cuenta
 * - `close`          `{ payments }`     → cobra: los pagos tienen que sumar exactamente el total
 * - `move`           `{ table_id }`     → pasa la cuenta a otra mesa
 * - `cancel`                            → libera una mesa abierta sin rondas
 */
export async function POST(request: Request, ctx: Ctx) {
  const { denied, actor } = await requireStaff(request);
  if (denied) return denied;
  try {
    const { id } = await ctx.params;
    const body = (await request.json()) as Record<string, unknown>;
    const code = sanitizeText(body.code, 24);
    switch (body.action) {
      case "add_round": {
        if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 40) {
          return NextResponse.json({ error: "La ronda tiene que tener entre 1 y 40 productos." }, { status: 400 });
        }
        const result = await addTableRound(id, body.items as CreateOrderInput["items"], actor ?? undefined);
        return NextResponse.json(result, { status: 201 });
      }
      case "serve_round":
        return NextResponse.json({ round: await markRoundServed(id, code) });
      case "cancel_round":
        return NextResponse.json({ round: await cancelTableRound(id, code) });
      case "request_bill":
        return NextResponse.json({ session: await requestTableBill(id) });
      case "close":
        return NextResponse.json(await closeTableSession(id, body.payments, actor ?? undefined));
      case "move":
        return NextResponse.json({
          session: await moveTableSession(id, typeof body.table_id === "string" ? body.table_id : ""),
        });
      case "cancel":
        return NextResponse.json({ session: await cancelTableSession(id) });
      default:
        return NextResponse.json({ error: "Acción inválida." }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json(
      { error: publicErrorMessage(error, "No se pudo actualizar la mesa") },
      { status: 400 }
    );
  }
}
