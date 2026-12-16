import { NextResponse } from "next/server";
import { requireAdminPin } from "@/lib/admin-auth";
import { createWaiter, listWaiters, waiterErrorResponse } from "@/lib/waiters";

export const dynamic = "force-dynamic";

/** Lista de mozos (sin PIN ni hash). Solo el dueño. */
export async function GET(request: Request) {
  const denied = await requireAdminPin(request);
  if (denied) return denied;
  try {
    return NextResponse.json({ waiters: await listWaiters() });
  } catch (error) {
    return waiterErrorResponse(error, "No se pudo leer la lista de mozos");
  }
}

/** Agrega un mozo. Body: `{ name, pin }`. Solo el dueño. */
export async function POST(request: Request) {
  const denied = await requireAdminPin(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as { name?: unknown; pin?: unknown };
    return NextResponse.json({ waiter: await createWaiter(body) }, { status: 201 });
  } catch (error) {
    return waiterErrorResponse(error, "No se pudo guardar el mozo");
  }
}
