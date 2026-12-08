import { NextResponse } from "next/server";
import { getStaffSession } from "@/lib/admin-auth";
import { getAppState } from "@/lib/repository";

export const dynamic = "force-dynamic";

/**
 * Snapshot de la app.
 * - Público (sin PIN válido): solo configuración pública y carta. NUNCA pedidos ni cierres de caja
 *   (contienen nombre, teléfono y dirección de los clientes).
 * - Con sesión de dueño (cookie httpOnly): snapshot completo para la consola /admin.
 * - Con sesión de mozo: pedidos y mesas, pero sin cierres de caja (Ganancias es solo del dueño).
 */
export async function GET(request: Request) {
  try {
    const { check, role } = await getStaffSession(request);
    const isStaff = check === "ok" && role !== null;
    const state = await getAppState({ includePrivate: isStaff });
    if (isStaff && role === "waiter") {
      return NextResponse.json({ ...state, cash_closures: [], scope: "admin", role });
    }
    return NextResponse.json({ ...state, scope: isStaff ? "admin" : "public", ...(isStaff ? { role } : {}) });
  } catch {
    return NextResponse.json({ error: "Error cargando estado" }, { status: 500 });
  }
}
