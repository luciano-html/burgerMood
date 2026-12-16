import { NextResponse } from "next/server";
import {
  adminDeniedResponse,
  applySessionCookie,
  clearSessionCookie,
  getStaffSession,
  loginWithPin,
} from "@/lib/admin-auth";
import { sanitizeText } from "@/lib/security";

export const dynamic = "force-dynamic";

/** Inicia sesión: valida el PIN y entrega la cookie httpOnly. */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { pin?: string };
    const candidate = sanitizeText(body.pin, 32);
    const { check, pinVersion, role, waiter } = await loginWithPin(candidate, request);
    if (check !== "ok" || !pinVersion) {
      if (check === "invalid" || check === "missing") {
        return NextResponse.json({ error: "PIN incorrecto." }, { status: 401 });
      }
      return adminDeniedResponse(check === "ok" ? "invalid" : check);
    }
    return applySessionCookie(
      NextResponse.json({ ok: true, role, name: waiter?.name ?? null }),
      pinVersion,
      role,
      waiter?.id ?? null
    );
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
}

/**
 * Indica si la cookie de sesión actual sigue siendo válida (para restaurar la sesión al recargar).
 * Si es un mozo, devuelve también su nombre ("Hola, Juan").
 */
export async function GET(request: Request) {
  const { check, role, actor } = await getStaffSession(request);
  return check === "ok"
    ? NextResponse.json({ ok: true, role, name: role === "waiter" ? actor?.name ?? null : null })
    : NextResponse.json({ ok: false }, { status: 401 });
}

/** Cierra sesión: borra la cookie. */
export async function DELETE() {
  return clearSessionCookie(NextResponse.json({ ok: true }));
}
