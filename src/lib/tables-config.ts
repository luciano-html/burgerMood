import type { TableConfig, TablePayment, TableSession } from "@/types/domain";

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max);
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Sanea la lista de mesas: ids y códigos únicos, nombre obligatorio. El orden del array es el orden. */
export function normalizeTables(raw?: TableConfig[] | null): TableConfig[] {
  if (!Array.isArray(raw)) return [];
  const ids = new Set<string>();
  const codes = new Set<string>();
  const result: TableConfig[] = [];
  for (const item of raw.slice(0, 120)) {
    if (!item || typeof item !== "object") continue;
    const name = cleanText(item.name, 40);
    if (!name) continue;
    const baseId = cleanText(item.id, 40) || slug(name) || `mesa-${result.length + 1}`;
    const id = ids.has(baseId) ? `${baseId}-${result.length + 1}` : baseId;
    ids.add(id);
    // Código corto para la cuenta (`M4-012`): el del config, o los dígitos del nombre, o la posición.
    const rawCode =
      cleanText(item.code, 6).toUpperCase().replace(/[^A-Z0-9]/g, "") ||
      (name.match(/\d+/)?.[0] ?? String(result.length + 1));
    const code = codes.has(rawCode) ? `${rawCode}${result.length + 1}` : rawCode;
    codes.add(code);
    result.push({
      id,
      name,
      code,
      area: cleanText(item.area, 30) || "Salón",
      capacity: Math.max(1, Math.min(30, Math.floor(Number(item.capacity) || 4))),
      is_active: item.is_active !== false,
    });
  }
  return result;
}

export const ACTIVE_SESSION_STATUSES: TableSession["status"][] = ["open", "bill_requested"];

export function isSessionActive(session: Pick<TableSession, "status">): boolean {
  return ACTIVE_SESSION_STATUSES.includes(session.status);
}

const SESSION_CODE_RE = /-(\d+)$/;

/** Número correlativo más alto de las cuentas (`M4-012` → 12). */
export function maxSessionNumber(sessions: Array<Pick<TableSession, "code">>): number {
  let max = 0;
  for (const s of sessions) {
    const m = SESSION_CODE_RE.exec(s.code);
    const n = m ? Number.parseInt(m[1], 10) : 0;
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max;
}

export function formatSessionCode(tableCode: string, n: number): string {
  return `M${tableCode}-${String(n).padStart(3, "0")}`;
}

/** Sanea los pagos de una mesa: medio válido y montos enteros > 0. */
export function sanitizePayments(raw: unknown): TablePayment[] {
  if (!Array.isArray(raw)) return [];
  const result: TablePayment[] = [];
  for (const entry of raw.slice(0, 10)) {
    const p = (entry ?? {}) as Partial<TablePayment>;
    const method = p.method === "cash" || p.method === "transfer" || p.method === "card" ? p.method : null;
    const amount = Math.round(Number(p.amount));
    if (!method) throw new Error("Elegí un medio de pago válido para cada pago.");
    if (!Number.isFinite(amount) || amount <= 0) throw new Error("Cada pago tiene que ser un monto mayor a cero.");
    if (amount > 10_000_000) throw new Error("El monto de un pago es demasiado alto.");
    result.push({ method, amount });
  }
  return result;
}
