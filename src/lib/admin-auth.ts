import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { getRawAdminPin, getRawWaiterPin, updateStoreSettings } from "@/lib/repository";
import { getClientIp, hashPin, verifyPin } from "@/lib/security";
import type { StaffRole } from "@/types/domain";

/** Intentos fallidos de PIN permitidos por IP dentro de la ventana. */
export const PIN_MAX_FAILS = 8;
/** Intentos fallidos de PIN permitidos entre TODAS las IPs (frena ataques distribuidos). */
export const PIN_GLOBAL_MAX_FAILS = 30;
export const PIN_WINDOW_SECONDS = 15 * 60;
/** Demora fija ante un PIN incorrecto: encarece la fuerza bruta. */
const FAIL_DELAY_MS = Number(process.env.CB_PIN_FAIL_DELAY_MS ?? 400);

/** Nombre de la cookie de sesión del panel (httpOnly: el JavaScript del navegador no la puede leer). */
export const SESSION_COOKIE = "cb_admin";
/** Duración de la sesión del panel. */
export const SESSION_TTL_SECONDS = 6 * 60 * 60;
/** La "versión" del PIN guardado se recuerda unos segundos para no consultar la base en cada polling. */
const PIN_VERSION_TTL_MS = 15_000;

let cachedPinVersion: { value: string; until: number } | null = null;

/** Debe llamarse cuando se cambia el PIN para invalidar la versión recordada en memoria. */
export function invalidateAdminPinCache(): void {
  cachedPinVersion = null;
}

/** `forbidden`: la sesión es válida pero es de mozo y la acción es solo del dueño. */
export type AdminCheck = "ok" | "missing" | "invalid" | "blocked" | "forbidden";

const ROLES: StaffRole[] = ["owner", "waiter"];

function sessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured) return configured;
  // Respaldo: deriva el secreto de la clave de servidor (que ya es secreta y solo existe en el servidor).
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceKey) return `cb-session:${serviceKey}`;
  return "cb-dev-session-secret";
}

/** Huella del PIN guardado: si se cambia el PIN, todas las sesiones anteriores dejan de valer. */
export function pinVersionOf(storedPin: string): string {
  return crypto.createHash("sha256").update(storedPin, "utf8").digest("hex").slice(0, 16);
}

/**
 * Huella de los dos PIN guardados (dueño y mozo): cambiar cualquiera de los dos invalida todas
 * las sesiones abiertas.
 */
export function combinedPinVersion(ownerPin: string, waiterPin: string): string {
  return pinVersionOf(waiterPin ? `${ownerPin}\n${waiterPin}` : ownerPin);
}

export async function currentPinVersion(): Promise<string> {
  const now = Date.now();
  if (cachedPinVersion && cachedPinVersion.until > now) return cachedPinVersion.value;
  const [owner, waiter] = await Promise.all([getRawAdminPin(), getRawWaiterPin()]);
  const value = combinedPinVersion(owner, waiter);
  cachedPinVersion = { value, until: now + PIN_VERSION_TTL_MS };
  return value;
}

function sign(expiresAtMs: number, role: StaffRole, pinVersion: string): string {
  return crypto
    .createHmac("sha256", sessionSecret())
    .update(`${expiresAtMs}.${role}.${pinVersion}`)
    .digest("hex");
}

/** Token de sesión firmado: `<vence en ms>.<rol>.<firma>`. No contiene el PIN. */
export function createSessionToken(
  pinVersion: string,
  now = Date.now(),
  role: StaffRole = "owner"
): string {
  const expiresAt = now + SESSION_TTL_SECONDS * 1000;
  return `${expiresAt}.${role}.${sign(expiresAt, role, pinVersion)}`;
}

/** Rol de un token válido, o `null` si está vencido, adulterado o firmado con otros PIN. */
export function verifySessionRole(token: string, pinVersion: string, now = Date.now()): StaffRole | null {
  const [expRaw, roleRaw, mac] = token.split(".");
  const expiresAt = Number(expRaw);
  const role = ROLES.find((r) => r === roleRaw);
  if (!role || !mac || !Number.isFinite(expiresAt) || expiresAt <= now) return null;
  const expected = sign(expiresAt, role, pinVersion);
  const a = Buffer.from(mac, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? role : null;
}

export function verifySessionToken(token: string, pinVersion: string, now = Date.now()): boolean {
  return verifySessionRole(token, pinVersion, now) !== null;
}

function readCookie(request: Request, name: string): string {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return "";
}

/** Cookie con la sesión del panel. */
export function applySessionCookie(
  response: NextResponse,
  pinVersion: string,
  role: StaffRole = "owner"
): NextResponse {
  response.cookies.set(SESSION_COOKIE, createSessionToken(pinVersion, Date.now(), role), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}

/** Defensa extra contra CSRF: en pedidos que modifican datos, el Origin debe ser el propio sitio. */
export function isSameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return !host || new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function verifyStaffPin(
  candidate: string
): Promise<{ ok: boolean; pinVersion: string; role: StaffRole }> {
  try {
    const [stored, waiterStored] = await Promise.all([getRawAdminPin(), getRawWaiterPin()]);
    const result = await verifyPin(candidate, stored);
    if (result.ok && result.legacy) {
      // Migra el PIN guardado en texto plano a hash (scrypt) en el primer ingreso válido.
      try {
        const hashed = await hashPin(candidate);
        await updateStoreSettings({ admin_pin: hashed });
        invalidateAdminPinCache();
        return { ok: true, pinVersion: combinedPinVersion(hashed, waiterStored), role: "owner" };
      } catch {
        // Si falla queda en texto plano hasta el próximo ingreso
      }
    }
    if (result.ok) {
      return { ok: true, pinVersion: combinedPinVersion(stored, waiterStored), role: "owner" };
    }
    // El PIN del mozo siempre se guarda hasheado (nunca hay uno por defecto).
    if (waiterStored) {
      const waiter = await verifyPin(candidate, waiterStored);
      if (waiter.ok && !waiter.legacy) {
        return { ok: true, pinVersion: combinedPinVersion(stored, waiterStored), role: "waiter" };
      }
    }
    return { ok: false, pinVersion: "", role: "owner" };
  } catch {
    return { ok: false, pinVersion: "", role: "owner" };
  }
}

/**
 * Valida un PIN (inicio de sesión) con límite de intentos fallidos por IP y global.
 * Si es correcto devuelve también la huella del PIN para firmar la cookie de sesión.
 */
export async function loginWithPin(
  candidateRaw: string,
  request: Request
): Promise<{ check: AdminCheck; pinVersion?: string; role?: StaffRole }> {
  const candidate = candidateRaw.trim().slice(0, 64);
  if (!candidate) return { check: "missing" };

  const ipKey = `pin:${getClientIp(request)}`;
  const globalKey = "pin:global";
  const [ipAllowed, globalAllowed] = await Promise.all([
    rateLimit(ipKey, { limit: PIN_MAX_FAILS, windowSeconds: PIN_WINDOW_SECONDS, increment: false }),
    rateLimit(globalKey, {
      limit: PIN_GLOBAL_MAX_FAILS,
      windowSeconds: PIN_WINDOW_SECONDS,
      increment: false,
    }),
  ]);
  if (!ipAllowed || !globalAllowed) return { check: "blocked" };

  const result = await verifyStaffPin(candidate);
  if (!result.ok) {
    await Promise.all([
      rateLimit(ipKey, { limit: PIN_MAX_FAILS, windowSeconds: PIN_WINDOW_SECONDS }),
      rateLimit(globalKey, { limit: PIN_GLOBAL_MAX_FAILS, windowSeconds: PIN_WINDOW_SECONDS }),
    ]);
    await new Promise((resolve) => setTimeout(resolve, FAIL_DELAY_MS));
    return { check: "invalid" };
  }
  return { check: "ok", pinVersion: result.pinVersion, role: result.role };
}

/** Valida la cookie de sesión del panel y devuelve el rol (dueño o mozo). */
export async function getStaffSession(
  request: Request
): Promise<{ check: Exclude<AdminCheck, "forbidden">; role: StaffRole | null }> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return { check: "missing", role: null };
  if (!isSameOrigin(request)) return { check: "invalid", role: null };
  try {
    const role = verifySessionRole(token, await currentPinVersion());
    return role ? { check: "ok", role } : { check: "invalid", role: null };
  } catch {
    return { check: "invalid", role: null };
  }
}

/**
 * Sesión de DUEÑO. Todas las rutas que ya existían usan esta: el mozo no entra a Ganancias,
 * Configuración, Carta ni puede borrar o editar pedidos.
 */
export async function checkAdminPin(request: Request): Promise<AdminCheck> {
  const { check, role } = await getStaffSession(request);
  if (check !== "ok") return check;
  return role === "owner" ? "ok" : "forbidden";
}

export function adminDeniedResponse(check: Exclude<AdminCheck, "ok">): NextResponse {
  if (check === "forbidden") {
    return NextResponse.json(
      { error: "Esta acción es solo para el encargado del local." },
      { status: 403 }
    );
  }
  if (check === "blocked") {
    return NextResponse.json(
      { error: "Demasiados intentos fallidos. Esperá unos minutos y volvé a probar." },
      { status: 429, headers: { "Retry-After": String(PIN_WINDOW_SECONDS) } }
    );
  }
  if (check === "missing") {
    return NextResponse.json(
      { error: "Acceso denegado. Ingresá el PIN de empleado." },
      { status: 401 }
    );
  }
  return NextResponse.json(
    { error: "Sesión expirada o PIN inválido. Volvé a ingresar al panel." },
    { status: 401 }
  );
}

export async function requireAdminPin(request: Request): Promise<NextResponse | null> {
  const check = await checkAdminPin(request);
  if (check === "ok") return null;
  return adminDeniedResponse(check);
}

/** Sesión de dueño o mozo (sección Mesas y lectura de pedidos). */
export async function requireStaff(
  request: Request
): Promise<{ denied: NextResponse | null; role: StaffRole | null }> {
  const { check, role } = await getStaffSession(request);
  if (check === "ok") return { denied: null, role };
  return { denied: adminDeniedResponse(check), role: null };
}
