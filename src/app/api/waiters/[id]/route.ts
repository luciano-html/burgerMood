import { NextResponse } from "next/server";
import { requireAdminPin } from "@/lib/admin-auth";
import { sanitizeText } from "@/lib/security";
import { updateWaiter, waiterErrorResponse } from "@/lib/waiters";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Renombra, cambia el PIN o desactiva/reactiva un mozo. Body: `{ name?, pin?, active? }`.
 * Cambiar el PIN o desactivarlo cierra solo las sesiones de ese mozo. Solo el dueño.
 * No hay DELETE: el historial de mesas nombra a cada mozo.
 */
export async function PATCH(request: Request, ctx: Ctx) {
  const denied = await requireAdminPin(request);
  if (denied) return denied;
  try {
    const { id } = await ctx.params;
    const body = (await request.json()) as { name?: unknown; pin?: unknown; active?: unknown };
    return NextResponse.json({ waiter: await updateWaiter(sanitizeText(id, 64), body) });
  } catch (error) {
    return waiterErrorResponse(error, "No se pudo actualizar el mozo");
  }
}
