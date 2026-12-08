/**
 * Mesas: cuenta por mesa, rondas, cobro con pagos mixtos, cierre de caja y acceso del mozo.
 * Es plata: la cuenta tiene que ser la suma de las rondas y el cierre tiene que cuadrar.
 */
import { describe, expect, it } from "vitest";
import type { AppStateSnapshot, CashClosure, Order, TableSession } from "@/types/domain";
import { ctx, login, req } from "./helpers";

const J = async <T>(res: Response) => (await res.json()) as T;
const tctx = (id: string) => ({ params: Promise.resolve({ id }) });

let owner = "";
let waiter = "";

async function open(tableId: string, cookie = waiter) {
  const { POST } = await import("@/app/api/tables/route");
  const res = await POST(req("/api/tables", { method: "POST", cookie, body: { table_id: tableId, guests: 3 } }));
  return { res, data: await J<{ session: TableSession; error?: string }>(res) };
}

async function act(id: string, body: Record<string, unknown>, cookie = waiter) {
  const { POST } = await import("@/app/api/tables/[id]/route");
  const res = await POST(req(`/api/tables/${id}`, { method: "POST", cookie, body }), tctx(id));
  return { res, data: await J<Record<string, unknown> & { error?: string }>(res) };
}

async function detail(id: string, cookie = waiter) {
  const { GET } = await import("@/app/api/tables/[id]/route");
  const res = await GET(req(`/api/tables/${id}`, { cookie }), tctx(id));
  return J<{ session: TableSession; rounds: Order[]; total: number; pending_rounds: number }>(res);
}

describe("acceso del mozo", () => {
  it("el dueño configura el PIN del mozo y el mozo entra con rol de mozo", async () => {
    owner = await login();
    const { PATCH } = await import("@/app/api/settings/route");
    const short = await PATCH(req("/api/settings", { method: "PATCH", cookie: owner, body: { waiter_pin: "123" } }));
    expect(short.status).toBe(400);
    const res = await PATCH(req("/api/settings", { method: "PATCH", cookie: owner, body: { waiter_pin: "mozo1234" } }));
    expect(res.status).toBe(200);
    // Cambiar un PIN renueva la cookie del dueño (las demás sesiones se cierran)
    owner = (res.headers.get("set-cookie") ?? "").split(";")[0];
    const settings = (await J<{ settings: AppStateSnapshot["settings"] }>(res)).settings;
    expect(settings.waiter_pin).toBeNull(); // el hash nunca sale del servidor

    const { POST } = await import("@/app/api/admin/auth/route");
    const loginRes = await POST(req("/api/admin/auth", { method: "POST", body: { pin: "mozo1234" }, ip: "10.8.8.8" }));
    expect(loginRes.status).toBe(200);
    expect((await J<{ role: string }>(loginRes)).role).toBe("waiter");
    waiter = (loginRes.headers.get("set-cookie") ?? "").split(";")[0];
  });

  it("el mozo ve pedidos y mesas pero no la caja, y no puede tocar lo del dueño", async () => {
    const { GET } = await import("@/app/api/state/route");
    const state = await J<AppStateSnapshot>(await GET(req("/api/state", { cookie: waiter })));
    expect(state.role).toBe("waiter");
    expect(state.scope).toBe("admin");
    expect(state.cash_closures).toEqual([]);
    expect(state.settings.tables.length).toBe(10);

    const { PATCH } = await import("@/app/api/settings/route");
    expect((await PATCH(req("/api/settings", { method: "PATCH", cookie: waiter, body: { is_open: false } }))).status).toBe(403);
    const { POST: closeCash } = await import("@/app/api/cash-closures/route");
    expect((await closeCash(req("/api/cash-closures", { method: "POST", cookie: waiter }))).status).toBe(403);
    const { PATCH: patchProduct } = await import("@/app/api/products/[id]/route");
    const p = await patchProduct(
      req("/api/products/cheese", { method: "PATCH", cookie: waiter, body: { is_available: false } }),
      { params: Promise.resolve({ id: "cheese" }) }
    );
    expect(p.status).toBe(403);
  });
});

describe("cuenta de una mesa", () => {
  let mesa4 = "";

  it("abre la mesa una sola vez", async () => {
    const { res, data } = await open("mesa-4");
    expect(res.status).toBe(201);
    expect(data.session.code).toMatch(/^M4-\d{3}$/);
    expect(data.session.status).toBe("open");
    mesa4 = data.session.id;

    const again = await open("mesa-4");
    expect(again.res.status).toBe(400);
    expect(again.data.error).toMatch(/ya tiene una cuenta abierta/);

    const ghost = await open("mesa-99");
    expect(ghost.res.status).toBe(400);
  });

  it("las rondas van a cocina con precios del servidor y la cuenta es la suma de las rondas", async () => {
    const r1 = await act(mesa4, {
      action: "add_round",
      items: [
        { productId: "persa", variantId: "doble", quantity: 2, unitPrice: 1, addons: [{ id: "bacon" }] },
        { productId: "coca-cola", variantId: "unico", quantity: 2 },
      ],
    });
    expect(r1.res.status).toBe(201);
    const round1 = r1.data.round as Order;
    expect(round1.source).toBe("table");
    expect(round1.fulfillment_type).toBe("dine_in");
    expect(round1.status).toBe("preparing");
    expect(round1.round_number).toBe(1);
    expect(round1.delivery_fee).toBe(0);
    // 2 × (17.500 + 2.000) + 2 × 3.900 = 46.800
    expect(round1.total).toBe(46800);
    expect(round1.status_history?.[0]?.status).toBe("preparing");

    const r2 = await act(mesa4, { action: "add_round", items: [{ productId: "papas-fritas", variantId: "bandeja", quantity: 1 }] });
    expect(r2.data.error).toBeUndefined();
    const round2 = r2.data.round as Order;
    expect(round2.round_number).toBe(2);

    const d = await detail(mesa4);
    expect(d.total).toBe(46800 + 10500);
    expect(d.pending_rounds).toBe(2);
  });

  it("no se cobra con rondas en cocina, ni con pagos que no suman exacto", async () => {
    const d = await detail(mesa4);
    const blocked = await act(mesa4, { action: "close", payments: [{ method: "cash", amount: d.total }] });
    expect(blocked.res.status).toBe(400);
    expect(blocked.data.error).toMatch(/cocina/);

    for (const r of d.rounds) {
      const served = await act(mesa4, { action: "serve_round", code: r.code });
      expect(served.res.status).toBe(200);
      expect((served.data.round as Order).status_history?.map((h) => h.status)).toEqual(["preparing", "served"]);
    }

    const short = await act(mesa4, { action: "close", payments: [{ method: "cash", amount: d.total - 100 }] });
    expect(short.res.status).toBe(400);
    expect(short.data.error).toMatch(/Faltan \$100/);
    const over = await act(mesa4, { action: "close", payments: [{ method: "cash", amount: d.total + 1 }] });
    expect(over.res.status).toBe(400);
    const negative = await act(mesa4, { action: "close", payments: [{ method: "cash", amount: -5 }, { method: "card", amount: d.total + 5 }] });
    expect(negative.res.status).toBe(400);
    const badMethod = await act(mesa4, { action: "close", payments: [{ method: "bitcoin", amount: d.total }] });
    expect(badMethod.res.status).toBe(400);
  });

  it("una ronda anulada deja de sumar, y pedir la cuenta y volver a pedir reabre la mesa", async () => {
    const extra = await act(mesa4, { action: "add_round", items: [{ productId: "heineken", variantId: "unico", quantity: 1 }] });
    const code = (extra.data.round as Order).code;
    const before = (await detail(mesa4)).total;
    const cancelled = await act(mesa4, { action: "cancel_round", code });
    expect((cancelled.data.round as Order).status).toBe("cancelled");
    expect((await detail(mesa4)).total).toBe(before - 5000);

    const bill = await act(mesa4, { action: "request_bill" });
    expect((bill.data.session as TableSession).status).toBe("bill_requested");
    const more = await act(mesa4, { action: "add_round", items: [{ productId: "dip-cheddar", variantId: "unico", quantity: 1 }] });
    expect((more.data.session as TableSession).status).toBe("open");
    await act(mesa4, { action: "serve_round", code: (more.data.round as Order).code });
  });

  it("las rondas no se borran ni se editan como pedidos sueltos", async () => {
    const d = await detail(mesa4);
    const code = d.rounds[0].code;
    const { DELETE, PUT } = await import("@/app/api/orders/[code]/route");
    const del = await DELETE(req(`/api/orders/${code}`, { method: "DELETE", cookie: owner }), ctx(code));
    expect(del.status).toBe(400);
    const put = await PUT(
      req(`/api/orders/${code}`, {
        method: "PUT",
        cookie: owner,
        body: { customer_name: "x", customer_phone: "", fulfillment_type: "pickup", payment_method: "cash", items: d.rounds[0].items },
      }),
      ctx(code)
    );
    expect(put.status).toBe(400);
  });

  it("cobra con pagos mixtos que suman exacto, y no se puede cobrar dos veces", async () => {
    const d = await detail(mesa4);
    const total = d.total;
    const res = await act(mesa4, {
      action: "close",
      payments: [
        { method: "cash", amount: 20000 },
        { method: "transfer", amount: 20000 },
        { method: "card", amount: total - 40000 },
      ],
    });
    expect(res.res.status).toBe(200);
    const session = res.data.session as TableSession;
    expect(session.status).toBe("closed");
    expect(session.total).toBe(total);
    expect(session.payments.reduce((s, p) => s + p.amount, 0)).toBe(total);
    expect(session.status_history.map((h) => h.status)).toEqual(["open", "bill_requested", "open", "closed"]);

    const twice = await act(mesa4, { action: "close", payments: [{ method: "cash", amount: total }] });
    expect(twice.res.status).toBe(400);
    // La mesa queda libre para la próxima cuenta
    const next = await open("mesa-4");
    expect(next.res.status).toBe(201);
    await act(next.data.session.id, { action: "cancel" });
  });
});

describe("mover y liberar mesas", () => {
  it("mueve la cuenta a una mesa libre pero no a una ocupada; libera solo sin rondas", async () => {
    const a = (await open("mesa-1")).data.session;
    const b = (await open("mesa-2")).data.session;
    const toBusy = await act(a.id, { action: "move", table_id: "mesa-2" });
    expect(toBusy.res.status).toBe(400);
    const moved = await act(a.id, { action: "move", table_id: "mesa-3" });
    expect((moved.data.session as TableSession).table_id).toBe("mesa-3");
    expect((moved.data.session as TableSession).code).toBe(a.code);

    await act(b.id, { action: "add_round", items: [{ productId: "sprite", variantId: "unico", quantity: 1 }] });
    const cannotFree = await act(b.id, { action: "cancel" });
    expect(cannotFree.res.status).toBe(400);
    const freed = await act(a.id, { action: "cancel" });
    expect((freed.data.session as TableSession).status).toBe("cancelled");
    // mesa-2 queda abierta con una ronda en cocina para el test del cierre de caja
  });
});

describe("cierre de caja con mesas", () => {
  it("suma las mesas cobradas por sus pagos y deja afuera las mesas abiertas", async () => {
    // Un pedido de mostrador entregado, para mezclar con la mesa
    const { POST: createOrder } = await import("@/app/api/orders/route");
    const posRes = await createOrder(
      req("/api/orders", {
        method: "POST",
        cookie: owner,
        body: {
          source: "pos",
          customer_name: "Mostrador",
          customer_phone: "",
          fulfillment_type: "pickup",
          payment_method: "card",
          items: [{ productId: "cheese", variantId: "simple", quantity: 1 }],
        },
      })
    );
    const pos = (await J<{ order: Order }>(posRes)).order;
    const { PATCH } = await import("@/app/api/orders/[code]/route");
    await PATCH(req(`/api/orders/${pos.code}`, { method: "PATCH", cookie: owner, body: { status: "completed" } }), ctx(pos.code));

    const { GET } = await import("@/app/api/state/route");
    const state = await J<AppStateSnapshot>(await GET(req("/api/state", { cookie: owner })));
    const closedTable = state.table_sessions!.find((t) => t.status === "closed")!;
    const openTable = state.table_sessions!.find((t) => t.status === "open" && t.table_id === "mesa-2")!;
    expect(openTable).toBeTruthy();

    const { POST } = await import("@/app/api/cash-closures/route");
    const res = await POST(req("/api/cash-closures", { method: "POST", cookie: owner }));
    expect(res.status).toBe(201);
    const closure = (await J<{ closure: CashClosure }>(res)).closure;

    const tablePaid = (m: string) =>
      closedTable.payments.filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0);
    expect(closure.total_amount).toBe(pos.total + closedTable.total);
    expect(closure.cash_amount).toBe(tablePaid("cash"));
    expect(closure.transfer_amount).toBe(tablePaid("transfer"));
    expect(closure.card_amount).toBe(pos.total + tablePaid("card"));
    expect(closure.cash_amount + closure.transfer_amount + (closure.card_amount ?? 0)).toBe(closure.total_amount);
    // Una venta por pedido suelto y una por mesa (no una por ronda)
    expect(closure.orders_count).toBe(2);
    expect(closure.table_sessions_count).toBe(1);
    const tableDetail = closure.orders_detail.find((o) => o.table_session_code === closedTable.code)!;
    expect(tableDetail.total).toBe(closedTable.total);
    // La ronda anulada (Heineken) no cuenta en lo vendido
    expect(closure.items_summary.some((i) => i.name === "Heineken")).toBe(false);
    expect(closure.items_summary.find((i) => i.name === "Persa")?.quantity).toBe(2);

    // Lo cerrado ya no vuelve a entrar; la mesa abierta sigue esperando
    const again = await POST(req("/api/cash-closures", { method: "POST", cookie: owner }));
    expect(again.status).toBe(400);
    const after = await J<AppStateSnapshot>(await GET(req("/api/state", { cookie: owner })));
    expect(after.table_sessions!.map((t) => t.id)).toEqual([openTable.id]);
  });

  it("cambiar el PIN del mozo cierra su sesión", async () => {
    const { PATCH } = await import("@/app/api/settings/route");
    const res = await PATCH(req("/api/settings", { method: "PATCH", cookie: owner, body: { waiter_pin: "otro5678" } }));
    expect(res.status).toBe(200);
    const { requireStaff } = await import("@/lib/admin-auth");
    const { denied } = await requireStaff(req("/api/tables", { cookie: waiter }));
    expect(denied?.status).toBe(401);
  });
});
