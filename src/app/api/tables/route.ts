import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/admin-auth";
import { publicErrorMessage } from "@/lib/security";
import { openTableSession } from "@/lib/tables";

export const dynamic = "force-dynamic";

/** Abre la cuenta de una mesa. Dueño o mozo. Body: `{ table_id, guests }`. */
export async function POST(request: Request) {
  const { denied, actor } = await requireStaff(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as { table_id?: unknown; guests?: unknown };
    const session = await openTableSession({
      table_id: typeof body.table_id === "string" ? body.table_id : "",
      guests: Number(body.guests) || 1,
    }, actor ?? undefined);
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: publicErrorMessage(error, "No se pudo abrir la mesa") },
      { status: 400 }
    );
  }
}
