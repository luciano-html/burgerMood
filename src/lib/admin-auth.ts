import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { getRawAdminPin, listWaiterRecords, updateStoreSettings, type WaiterRecord } from "@/lib/repository";
import { getClientIp, hashPin, verifyPin } from "@/lib/security";
import type { StaffActor, StaffRole } from "@/types/domain";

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
/**
 * Los PIN guardados (dueño y mozos) se recuerdan unos segundos para no consultar la base en cada
 * sondeo. En otra instancia del servidor, desactivar un mozo puede tardar hasta esto en cortarle.
 */
const PIN_STATE_TTL_MS = 15_000;

/** Nombre con el que queda registrado el dueño en el historial de mesas. */
export const OWNER_ACTOR_NAME = "Dueño";

interface PinState {
  owner: string;
  waiters: WaiterRecord[];
}

let cachedPins: { value: PinState; until: number } | null = null;

/** Debe llamarse al cambiar un PIN o un mozo, para olvidar lo recordado en memoria. */
export function invalidateAdminPinCache(): void {
  cachedPins = null;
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

/** Huella de un PIN guardado: si cambia, las sesiones firmadas con la anterior dejan de valer. */
export function pinVersionOf(storedPin: string): string {
  return crypto.createHash("sha256").update(storedPin, "utf8").digest("hex").slice(0, 16);
}

/**
 * Huella de la sesión de un mozo: depende del PIN del dueño y del suyo. Cambiar el PIN del dueño
 * cierra todas las sesiones; cambiar el de un mozo (o desactivarlo) cierra solo las suyas.
 */
export function waiterPinVersion(ownerPin: string, waiter: Pick<WaiterRecord, "id" | "pin_hash">): string {
  return pinVersionOf(`${ownerPin}\n${waiter.id}\n${waiter.pin_hash}`);
}

async function loadPinState(): Promise<PinState> {
  const now = Date.now();
  if (cachedPins && cachedPins.until > now) return cachedPins.value;
  const [owner, waiters] = await Promise.all([getRawAdminPin(), listWaiterRecords()]);
  const value = { owner, waiters };
  cachedPins = { value, until: now + PIN_STATE_TTL_MS };
  return value;
}

/** Huella vigente de la sesión del dueño (para renovar su cookie al cambiar el PIN). */
export async function currentPinVersion(): Promise<string> {
  return pinVersionOf((await loadPinState()).owner);
}

/** Mozos con el hash del PIN, para validar que un PIN nuevo no se repita. Solo servidor. */
export async function listStaffPins(): Promise<PinState> {
  invalidateAdminPinCache();
  return loadPinState();
}

function sign(expiresAtMs: number, role: StaffRole, waiterId: string, pinVersion: string): string {
  return crypto
    .createHmac("sha256", sessionSecret())
    .update(`${expiresAtMs}.${role}.${waiterId}.${pinVersion}`)
    .digest("hex");
}

/** Token de sesión firmado: `<vence en ms>.<rol>.<id del mozo o ->.<firma>`. No contiene el PIN. */
export function createSessionToken(
  pinVersion: string,
  now = Date.now(),
  role: StaffRole = "owner",
  waiterId: string | null = null
): string {
  const expiresAt = now + SESSION_TTL_SECONDS * 1000;
  const wid = role === "waiter" && waiterId ? waiterId : "-";
  return `${expiresAt}.${role}.${wid}.${sign(expiresAt, role, wid, pinVersion)}`;
}

interface ParsedToken {
  expiresAt: number;
  role: StaffRole;
  waiterId: string | null;
  wid: string;
  mac: string;
}

function parseSessionToken(token: string, now: number): ParsedToken | null {
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [expRaw, roleRaw, wid, mac] = parts;
  const expiresAt = Number(expRaw);
  const role = ROLES.find((r) => r === roleRaw);
  if (!role || !mac || !wid || !Number.isFinite(expiresAt) || expiresAt <= now) return null;
  if (role === "waiter" && wid === "-") return null;
  if (role === "owner" && wid !== "-") return null;
  return { expiresAt, role, waiterId: wid === "-" ? null : wid, wid, mac };
}

function macMatches(parsed: ParsedToken, pinVersion: string): boolean {
  const expected = sign(parsed.expiresAt, parsed.role, parsed.wid, pinVersion);
  const a = Buffer.from(parsed.mac, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Rol de un token válido para esa huella, o `null` si está vencido, adulterado o firmado con otra. */
export function verifySessionRole(token: string, pinVersion: string, now = Date.now()): StaffRole | null {
  const parsed = parseSessionToken(token, now);
  return parsed && macMatches(parsed, pinVersion) ? parsed.role : null;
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
  role: StaffRole = "owner",
  waiterId: string | null = null
): NextResponse {
  response.cookies.set(SESSION_COOKIE, createSessionToken(pinVersion, Date.now(), role, waiterId), {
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

interface StaffPinMatch {
  ok: boolean;
  pinVersion: string;
  role: StaffRole;
  waiter: StaffActor | null;
}

const NO_MATCH: StaffPinMatch = { ok: false, pinVersion: "", role: "owner", waiter: null };

async function verifyStaffPin(candidate: string): Promise<StaffPinMatch> {
  try {
    const { owner: stored, waiters } = await listStaffPins();
    const result = await verifyPin(candidate, stored);
    if (result.ok && result.legacy) {
      // Migra el PIN guardado en texto plano a hash (scrypt) en el primer ingreso válido.
      try {
        const hashed = await hashPin(candidate);
        await updateStoreSettings({ admin_pin: hashed });
        invalidateAdminPinCache();
        return { ok: true, pinVersion: pinVersionOf(hashed), role: "owner", waiter: null };
      } catch {
        // Si falla queda en texto plano hasta el próximo ingreso
      }
    }
    if (result.ok) return { ok: true, pinVersion: pinVersionOf(stored), role: "owner", waiter: null };
    // Los PIN de los mozos siempre se guardan hasheados (nunca hay uno por defecto). No se repiten.
    for (const waiter of waiters) {
      if (!waiter.active || !waiter.pin_hash) continue;
      const match = await verifyPin(candidate, waiter.pin_hash);
      if (match.ok && !match.legacy) {
        return {
          ok: true,
          pinVersion: waiterPinVersion(stored, waiter),
          role: "waiter",
          waiter: { id: waiter.id, name: waiter.name },
        };
      }
    }
    return NO_MATCH;
  } catch {
    return NO_MATCH;
  }
}

/**
 * Valida un PIN (inicio de sesión) con límite de intentos fallidos por IP y global.
 * Si es correcto devuelve también la huella para firmar la cookie y, si es mozo, quién es.
 */
export async function loginWithPin(
  candidateRaw: string,
  request: Request
): Promise<{ check: AdminCheck; pinVersion?: string; role?: StaffRole; waiter?: StaffActor | null }> {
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
  return { check: "ok", pinVersion: result.pinVersion, role: result.role, waiter: result.waiter };
}

export interface StaffSession {
  check: Exclude<AdminCheck, "forbidden">;
  role: StaffRole | null;
  /** Quién es: el mozo con su nombre, o el dueño (`id: null`). */
  actor: StaffActor | null;
}

/**
 * Valida la cookie de sesión del panel. Un mozo desactivado, o cuyo PIN cambió, queda afuera
 * (la huella de su sesión ya no coincide).
 */
export async function getStaffSession(request: Request): Promise<StaffSession> {
  const denied = (check: StaffSession["check"]): StaffSession => ({ check, role: null, actor: null });
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return denied("missing");
  if (!isSameOrigin(request)) return denied("invalid");
  try {
    const parsed = parseSessionToken(token, Date.now());
    if (!parsed) return denied("invalid");
    const { owner, waiters } = await loadPinState();
    if (!owner) return denied("invalid");
    if (parsed.role === "owner") {
      return macMatches(parsed, pinVersionOf(owner))
        ? { check: "ok", role: "owner", actor: { id: null, name: OWNER_ACTOR_NAME } }
        : denied("invalid");
    }
    const waiter = waiters.find((w) => w.id === parsed.waiterId);
    if (!waiter || !waiter.active || !macMatches(parsed, waiterPinVersion(owner, waiter))) {
      return denied("invalid");
    }
    return { check: "ok", role: "waiter", actor: { id: waiter.id, name: waiter.name } };
  } catch {
    return denied("invalid");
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

/** Solo el dueño. */
export async function requireAdminPin(request: Request): Promise<NextResponse | null> {
  const check = await checkAdminPin(request);
  if (check === "ok") return null;
  return adminDeniedResponse(check);
}

/** Sesión de dueño o mozo (sección Mesas y lectura de pedidos). Devuelve también quién es. */
export async function requireStaff(
  request: Request
): Promise<{ denied: NextResponse | null; role: StaffRole | null; actor: StaffActor | null }> {
  const { check, role, actor } = await getStaffSession(request);
  if (check === "ok") return { denied: null, role, actor };
  return { denied: adminDeniedResponse(check), role: null, actor: null };
}
