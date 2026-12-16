/**
 * Mozos: cada uno entra con su nombre y su PIN.
 *
 * Reglas:
 * - Se entra solo con el PIN, así que ningún PIN se repite (ni entre mozos ni con el del dueño).
 *   El hash lleva sal, por eso no alcanza un índice único: se compara contra todos al guardar.
 * - Mínimo 6 caracteres. El hash nunca sale del servidor.
 * - No se borran (el historial de mesas los nombra): se desactivan.
 * - Cambiar el PIN de un mozo o desactivarlo cierra solo sus sesiones (ver `admin-auth.ts`).
 */
import { NextResponse } from "next/server";
import { invalidateAdminPinCache, listStaffPins } from "@/lib/admin-auth";
import { insertWaiter, updateWaiterRecord, WaitersUnavailableError, type WaiterRecord } from "@/lib/repository";
import { hashPin, MIN_PIN_LENGTH, publicErrorMessage, sanitizeText, verifyPin } from "@/lib/security";
import type { Waiter } from "@/types/domain";

export const MAX_WAITER_NAME = 40;
const MAX_WAITERS = 60;

/** Error de validación que se puede mostrar tal cual (con su código HTTP). */
export class WaiterInputError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export const PIN_IN_USE_MESSAGE = "Ese PIN ya lo usa otra persona. Elegí otro.";

export function toPublicWaiter(record: WaiterRecord): Waiter {
  return {
    id: record.id,
    name: record.name,
    active: record.active,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}

function cleanName(raw: unknown): string {
  const name = sanitizeText(raw, MAX_WAITER_NAME).replace(/\s+/g, " ");
  if (!name) throw new WaiterInputError("Escribí el nombre del mozo.");
  return name;
}

function cleanPin(raw: unknown): string {
  const pin = sanitizeText(raw, 32);
  if (pin.length < MIN_PIN_LENGTH) {
    throw new WaiterInputError(`El PIN tiene que tener al menos ${MIN_PIN_LENGTH} caracteres.`);
  }
  return pin;
}

/**
 * ¿Algún otro ya entra con este PIN? Compara contra el dueño (salvo `skipOwner`) y contra todos
 * los mozos, también los desactivados (así reactivar uno nunca choca), menos `exceptWaiterId`.
 */
export async function isPinTaken(
  pin: string,
  options: { exceptWaiterId?: string; skipOwner?: boolean } = {}
): Promise<boolean> {
  const { owner, waiters } = await listStaffPins();
  if (!options.skipOwner && owner && (await verifyPin(pin, owner)).ok) return true;
  for (const waiter of waiters) {
    if (waiter.id === options.exceptWaiterId || !waiter.pin_hash) continue;
    if ((await verifyPin(pin, waiter.pin_hash)).ok) return true;
  }
  return false;
}

export async function listWaiters(): Promise<Waiter[]> {
  const { waiters } = await listStaffPins();
  return waiters.map(toPublicWaiter);
}

async function assertNameFree(name: string, exceptId?: string) {
  const { waiters } = await listStaffPins();
  const taken = waiters.some((w) => w.id !== exceptId && w.name.toLowerCase() === name.toLowerCase());
  if (taken) throw new WaiterInputError("Ya hay un mozo con ese nombre. Sumale el apellido o una inicial.", 409);
}

export async function createWaiter(input: { name?: unknown; pin?: unknown }): Promise<Waiter> {
  const name = cleanName(input.name);
  const pin = cleanPin(input.pin);
  const { waiters } = await listStaffPins();
  if (waiters.length >= MAX_WAITERS) throw new WaiterInputError("Llegaste al máximo de mozos cargados.");
  await assertNameFree(name);
  if (await isPinTaken(pin)) throw new WaiterInputError(PIN_IN_USE_MESSAGE, 409);
  const record = await insertWaiter({ name, pin_hash: await hashPin(pin) });
  invalidateAdminPinCache();
  return toPublicWaiter(record);
}

export async function updateWaiter(
  id: string,
  input: { name?: unknown; pin?: unknown; active?: unknown }
): Promise<Waiter> {
  const patch: Partial<Pick<WaiterRecord, "name" | "pin_hash" | "active">> = {};
  if (input.name !== undefined) {
    patch.name = cleanName(input.name);
    await assertNameFree(patch.name, id);
  }
  if (input.pin !== undefined) {
    const pin = cleanPin(input.pin);
    if (await isPinTaken(pin, { exceptWaiterId: id })) throw new WaiterInputError(PIN_IN_USE_MESSAGE, 409);
    patch.pin_hash = await hashPin(pin);
  }
  if (input.active !== undefined) {
    if (typeof input.active !== "boolean") throw new WaiterInputError("Estado inválido.");
    patch.active = input.active;
  }
  if (Object.keys(patch).length === 0) throw new WaiterInputError("No hay nada para cambiar.");
  const record = await updateWaiterRecord(id, patch);
  if (!record) throw new WaiterInputError("No se encontró ese mozo.", 404);
  invalidateAdminPinCache();
  return toPublicWaiter(record);
}

/** Respuesta de error de las rutas de mozos: los de validación se muestran tal cual. */
export function waiterErrorResponse(error: unknown, fallback: string): NextResponse {
  if (error instanceof WaiterInputError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof WaitersUnavailableError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  return NextResponse.json({ error: publicErrorMessage(error, fallback) }, { status: 500 });
}
