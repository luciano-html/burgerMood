/**
 * Mozos con nombre y PIN propio: login, PIN único, sesiones por mozo, desactivar, migración desde
 * el PIN compartido viejo e historial de quién abrió, cargó y cobró cada mesa.
 */
import { describe, expect, it } from "vitest";
import type { Order, TableSession, Waiter } from "@/types/domain";
import { login, req } from "./helpers";

const J = async <T>(res: Response) => (await res.json()) as T;
const ictx = (id: string) => ({ params: Promise.resolve({ id }) });
const cookieOf = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

let owner = "";
const ids: Record<string, string> = {};
const sessions: Record<string, string> = {};

async function signIn(pin: string, ip = "10.7.7.7") {
  const { POST } = await import("@/app/api/admin/auth/route");
  return POST(req("/api/admin/auth", { method: "POST", body: { pin }, ip }));
}

async function addWaiter(name: string, pin: string, cookie = owner) {
  const { POST } = await import("@/app/api/waiters/route");
  return POST(req("/api/waiters", { method: "POST", cookie, body: { name, pin } }));
}

async function patchWaiter(id: string, body: Record<string, unknown>, cookie = owner) {
  const { PATCH } = await import("@/app/api/waiters/[id]/route");
  return PATCH(req(`/api/waiters/${id}`, { method: "PATCH", cookie, body }), ictx(id));
}

async function isLoggedIn(cookie: string) {
  const { requireStaff } = await import("@/lib/admin-auth");
  return (await requireStaff(req("/api/tables", { cookie }))).denied === null;
}

describe("migración desde el PIN de mozo compartido", () => {
  it("el waiter_pin viejo funciona como un mozo «Mozo» y se puede editar", async () => {
    const { updateStoreSettings } = await import("@/lib/repository");
    const { hashPin } = await import("@/lib/security");
    const { invalidateAdminPinCache } = await import("@/lib/admin-auth");
    await updateStoreSettings({ waiter_pin: await hashPin("viejo1234") });
    invalidateAdminPinCache();

    const res = await signIn("viejo1234");
    expect(res.status).toBe(200);
    expect(await J<{ role: string; name: string }>(res)).toMatchObject({ role: "waiter", name: "Mozo" });

    owner = await login();
    const { GET } = await import("@/app/api/waiters/route");
    const list = await J<{ waiters: Waiter[] }>(await GET(req("/api/waiters", { cookie: owner })));
    expect(list.waiters.map((w) => w.name)).toEqual(["Mozo"]);

    // Al editarlo se guarda como mozo de verdad y conserva su PIN
    const renamed = await patchWaiter(list.waiters[0].id, { name: "Mozo viejo" });
    expect(renamed.status).toBe(200);
    ids.legacy = (await J<{ waiter: Waiter }>(renamed)).waiter.id;
    expect(ids.legacy).not.toBe("legacy");
    expect((await signIn("viejo1234")).status).toBe(200);
    // Lo desactivamos para que no moleste en el resto de las pruebas
    expect((await patchWaiter(ids.legacy, { active: false })).status).toBe(200);
  });
});

describe("alta de mozos", () => {
  it("solo el dueño carga mozos y la respuesta nunca trae el PIN ni el hash", async () => {
    const res = await addWaiter("Juan", "juan1234");
    expect(res.status).toBe(201);
    const text = await res.text();
    expect(text).not.toContain("juan1234");
    expect(text).not.toContain("scrypt");
    ids.juan = (JSON.parse(text) as { waiter: Waiter }).waiter.id;

    const ana = await addWaiter("Ana", "ana12345");
    expect(ana.status).toBe(201);
    ids.ana = (await J<{ waiter: Waiter }>(ana)).waiter.id;

    const { GET } = await import("@/app/api/waiters/route");
    const list = await (await GET(req("/api/waiters", { cookie: owner }))).text();
    expect(list).not.toContain("pin_hash");
    expect(list).not.toContain("scrypt");

    const juanCookie = cookieOf(await signIn("juan1234"));
    expect((await GET(req("/api/waiters", { cookie: juanCookie }))).status).toBe(403);
    expect((await addWaiter("Pepe", "pepe1234", juanCookie)).status).toBe(403);
    expect((await addWaiter("Pepe", "pepe1234", "")).status).toBe(401);
  });

  it("valida nombre y largo del PIN", async () => {
    expect((await addWaiter("", "valido123")).status).toBe(400);
    expect((await addWaiter("Corto", "12345")).status).toBe(400);
    expect((await addWaiter("juan", "otro99999")).status).toBe(409); // nombre repetido
  });

  it("rechaza un PIN repetido: de otro mozo, de uno desactivado o del dueño", async () => {
    const dup = await addWaiter("Pepe", "juan1234");
    expect(dup.status).toBe(409);
    const body = await J<{ error: string }>(dup);
    expect(body.error).toContain("Ese PIN ya lo usa otra persona");
    expect(body.error).not.toContain("Juan");
    expect((await addWaiter("Pepe", "viejo1234")).status).toBe(409); // el del mozo desactivado
    expect((await patchWaiter(ids.ana, { pin: "juan1234" })).status).toBe(409);
    // Volver a poner su propio PIN no choca consigo mismo
    expect((await patchWaiter(ids.ana, { pin: "ana12345" })).status).toBe(200);

    // El dueño no puede elegir el PIN de un mozo, ni un mozo el del dueño
    const { PATCH } = await import("@/app/api/settings/route");
    const clash = await PATCH(req("/api/settings", { method: "PATCH", cookie: owner, body: { admin_pin: "juan1234" } }));
    expect(clash.status).toBe(409);
    const ok = await PATCH(req("/api/settings", { method: "PATCH", cookie: owner, body: { admin_pin: "dueno2026" } }));
    expect(ok.status).toBe(200);
    owner = cookieOf(ok);
    expect((await addWaiter("Pepe", "dueno2026")).status).toBe(409);
  });
});

describe("login y sesiones por mozo", () => {
  it("cada mozo entra con su PIN y la app sabe quién es", async () => {
    const juan = await signIn("juan1234");
    expect(await J<{ role: string; name: string }>(juan)).toMatchObject({ role: "waiter", name: "Juan" });
    const ana = await signIn("ana12345");
    expect(await J<{ name: string }>(ana)).toMatchObject({ name: "Ana" });
    const dueno = await signIn("dueno2026");
    expect(await J<{ role: string }>(dueno)).toMatchObject({ role: "owner" });
    expect((await signIn("nadie9999")).status).toBe(401);

    const { GET } = await import("@/app/api/admin/auth/route");
    const me = await J<{ role: string; name: string }>(await GET(req("/api/admin/auth", { cookie: cookieOf(juan) })));
    expect(me).toMatchObject({ role: "waiter", name: "Juan" });
  });

  it("cambiar el PIN de un mozo cierra solo su sesión", async () => {
    const juan = cookieOf(await signIn("juan1234"));
    const ana = cookieOf(await signIn("ana12345"));
    expect((await patchWaiter(ids.ana, { pin: "ana99999" })).status).toBe(200);
    expect(await isLoggedIn(ana)).toBe(false);
    expect(await isLoggedIn(juan)).toBe(true);
    expect(await isLoggedIn(owner)).toBe(true);
    expect((await signIn("ana12345")).status).toBe(401);
    expect((await signIn("ana99999")).status).toBe(200);
  });

  it("renombrar no corta la sesión; desactivar sí, y no puede volver a entrar", async () => {
    const juan = cookieOf(await signIn("juan1234"));
    expect((await patchWaiter(ids.juan, { name: "Juan P." })).status).toBe(200);
    expect(await isLoggedIn(juan)).toBe(true);

    expect((await patchWaiter(ids.juan, { active: false })).status).toBe(200);
    expect(await isLoggedIn(juan)).toBe(false);
    const { POST } = await import("@/app/api/tables/route");
    const blocked = await POST(req("/api/tables", { method: "POST", cookie: juan, body: { table_id: "mesa-1" } }));
    expect(blocked.status).toBe(401);
    expect((await signIn("juan1234")).status).toBe(401);

    expect((await patchWaiter(ids.juan, { active: true, name: "Juan" })).status).toBe(200);
    expect((await signIn("juan1234")).status).toBe(200);
  });

  it("cambiar el PIN del dueño cierra todas las sesiones", async () => {
    const juan = cookieOf(await signIn("juan1234"));
    const ana = cookieOf(await signIn("ana99999"));
    const { PATCH } = await import("@/app/api/settings/route");
    const res = await PATCH(req("/api/settings", { method: "PATCH", cookie: owner, body: { admin_pin: "dueno3030" } }));
    expect(res.status).toBe(200);
    const oldOwner = owner;
    owner = cookieOf(res);
    expect(await isLoggedIn(juan)).toBe(false);
    expect(await isLoggedIn(ana)).toBe(false);
    expect(await isLoggedIn(oldOwner)).toBe(false);
    expect(await isLoggedIn(owner)).toBe(true);
  });

  it("una cookie con el formato viejo (sin mozo) ya no sirve", async () => {
    const { createSessionToken, currentPinVersion } = await import("@/lib/admin-auth");
    const token = createSessionToken(await currentPinVersion());
    const [exp, role, , mac] = token.split(".");
    expect(await isLoggedIn(`cb_admin=${exp}.${role}.${mac}`)).toBe(false);
    expect(await isLoggedIn(`cb_admin=${token}`)).toBe(true);
  });
});

describe("historial: quién abrió, cargó y cobró", () => {
  it("queda el nombre de cada uno y no cambia si después se renombra", async () => {
    const juan = cookieOf(await signIn("juan1234"));
    const ana = cookieOf(await signIn("ana99999"));
    const { POST: openTable } = await import("@/app/api/tables/route");
    const { GET, POST } = await import("@/app/api/tables/[id]/route");

    const opened = await openTable(req("/api/tables", { method: "POST", cookie: juan, body: { table_id: "mesa-3", guests: 2 } }));
    expect(opened.status).toBe(201);
    const session = (await J<{ session: TableSession }>(opened)).session;
    sessions.m3 = session.id;
    expect(session.opened_by_name).toBe("Juan");

    const act = (cookie: string, body: Record<string, unknown>) =>
      POST(req(`/api/tables/${session.id}`, { method: "POST", cookie, body }), ictx(session.id));
    const r1 = await act(juan, { action: "add_round", items: [{ productId: "cheese", variantId: "simple", quantity: 1 }] });
    expect(r1.status).toBe(201);
    const r2 = await act(ana, { action: "add_round", items: [{ productId: "cheese", variantId: "simple", quantity: 1 }] });
    expect(r2.status).toBe(201);
    const round1 = (await J<{ round: Order }>(r1)).round;
    const round2 = (await J<{ round: Order }>(r2)).round;
    expect(round1.waiter_name).toBe("Juan");
    expect(round2.waiter_name).toBe("Ana");

    for (const round of [round1, round2]) {
      expect((await act(ana, { action: "serve_round", code: round.code })).status).toBe(200);
    }
    const total = round1.total + round2.total;
    const closed = await act(ana, {
      action: "close",
      payments: [
        { method: "cash", amount: round1.total },
        { method: "card", amount: total - round1.total },
      ],
    });
    expect(closed.status).toBe(200);
    expect((await J<{ session: TableSession }>(closed)).session.closed_by_name).toBe("Ana");

    // Renombrar a Juan no cambia lo que ya pasó
    expect((await patchWaiter(ids.juan, { name: "Juan Pérez" })).status).toBe(200);
    const detail = await J<{ session: TableSession; rounds: Order[] }>(
      await GET(req(`/api/tables/${session.id}`, { cookie: owner }), ictx(session.id))
    );
    expect(detail.session.opened_by_name).toBe("Juan");
    expect(detail.rounds.map((r) => r.waiter_name)).toEqual(["Juan", "Ana"]);
  });
});
