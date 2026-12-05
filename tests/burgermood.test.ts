/**
 * Reglas propias de Burger Mood donde se pierde plata: agregados con precio, insumos por tipo
 * (medallones y quesos) y pago con Tarjeta / QR solo en el local.
 */
import { describe, expect, it } from "vitest";
import { calculateSuppliesSummary } from "@/lib/supplies";
import type { AppStateSnapshot, CashClosure, Order, OrderItem, Product } from "@/types/domain";
import { ctx, login, req } from "./helpers";

const J = async <T>(res: Response) => (await res.json()) as T;
let cookie = "";
let products: Product[] = [];

let phoneSeq = 0;
async function createOrder(body: Record<string, unknown>, ip = "20.0.0.1") {
  const { POST } = await import("@/app/api/orders/route");
  // Un teléfono distinto por pedido: el antispam limita 4 pedidos por teléfono cada 10 minutos.
  if (body.source === "web") body = { ...body, customer_phone: `34255${String(++phoneSeq).padStart(5, "0")}` };
  const res = await POST(req("/api/orders", { method: "POST", body, ip, cookie: body.source === "pos" ? cookie : undefined }));
  return { res, data: await J<{ order: Order; error?: string }>(res) };
}

const webBase = {
  source: "web",
  customer_name: "Cliente Mood",
  customer_phone: "3425559999",
  fulfillment_type: "pickup",
  payment_method: "cash",
};

const product = (id: string) => products.find((p) => p.id === id)!;

describe("agregados con precio por ítem", () => {
  it("0. preparación: local abierto y carta de Burger Mood", async () => {
    cookie = await login();
    const { PATCH } = await import("@/app/api/settings/route");
    await PATCH(req("/api/settings", { method: "PATCH", body: { is_open: true }, cookie }));
    const { GET } = await import("@/app/api/state/route");
    const state = await J<AppStateSnapshot>(await GET(req("/api/state")));
    products = state.products;
    expect(product("oklahoma").patty_type).toBe("smash");
    expect(state.settings.addons.map((a) => a.id)).toContain("medallon-extra");
  });

  it("el precio de la línea es base + agregados, calculado en el servidor (el del navegador se ignora)", async () => {
    const { res, data } = await createOrder(
      {
        ...webBase,
        items: [
          {
            productId: "persa",
            variantId: "doble",
            quantity: 2,
            unitPrice: 1,
            addons: [
              { id: "bacon", quantity: 1, price: 1 },
              { id: "huevo", quantity: 2 },
            ],
          },
        ],
      },
      "20.0.0.2"
    );
    expect(res.status).toBe(201);
    const line = data.order.items[0];
    // Persa doble 17.500 + bacon 2.000 + 2 × huevo 2.000 = 23.500 por unidad
    expect(line.basePrice).toBe(17500);
    expect(line.unitPrice).toBe(23500);
    expect(data.order.subtotal).toBe(47000);
    expect(data.order.total).toBe(data.order.subtotal + data.order.delivery_fee);
    expect(line.addons?.map((a) => [a.id, a.unitPrice, a.quantity])).toEqual([
      ["bacon", 2000, 1],
      ["huevo", 2000, 2],
    ]);
    // Los agregados llegan a cocina y al WhatsApp aunque solo se mire el comentario
    expect(line.comment).toContain("+ Bacon en tiras");
    expect(line.comment).toContain("+ 2x Huevo");
    expect(data.order.whatsapp_message).toContain("+ Bacon en tiras");
  });

  it("rechaza agregados ocultos, inexistentes o sobre productos que no los aceptan", async () => {
    const hidden = await createOrder(
      { ...webBase, items: [{ productId: "infantil", variantId: "simple", quantity: 1, addons: [{ id: "medallon-extra" }] }] },
      "20.0.0.3"
    );
    expect(hidden.res.status).toBe(400);

    const missing = await createOrder(
      { ...webBase, items: [{ productId: "denver", variantId: "simple", quantity: 1, addons: [{ id: "trufa" }] }] },
      "20.0.0.4"
    );
    expect(missing.res.status).toBe(400);

    const onCombo = await createOrder(
      { ...webBase, items: [{ productId: "promo-cheese", variantId: "combo", quantity: 1, addons: [{ id: "bacon" }] }] },
      "20.0.0.5"
    );
    expect(onCombo.res.status).toBe(400);

    const onDrink = await createOrder(
      { ...webBase, items: [{ productId: "coca-cola", variantId: "unico", quantity: 1, addons: [{ id: "bacon" }] }] },
      "20.0.0.6"
    );
    expect(onDrink.res.status).toBe(400);
  });

  it("al editar, un agregado que ya estaba conserva su precio y uno nuevo toma el precio actual", async () => {
    const { data } = await createOrder(
      { ...webBase, items: [{ productId: "denver", variantId: "doble", quantity: 1, addons: [{ id: "bacon" }] }] },
      "20.0.0.7"
    );
    const order = data.order;

    // Sube el bacon y el huevo en la carta
    const { PATCH } = await import("@/app/api/settings/route");
    const { GET } = await import("@/app/api/state/route");
    const state = await J<AppStateSnapshot>(await GET(req("/api/state")));
    const pricier = state.settings.addons.map((a) =>
      a.id === "bacon" ? { ...a, price: 9000 } : a.id === "huevo" ? { ...a, price: 2500 } : a
    );
    await PATCH(req("/api/settings", { method: "PATCH", body: { addons: pricier }, cookie }));

    const { PUT } = await import("@/app/api/orders/[code]/route");
    const res = await PUT(
      req(`/api/orders/${order.code}`, {
        method: "PUT",
        cookie,
        body: {
          customer_name: order.customer_name,
          customer_phone: order.customer_phone,
          fulfillment_type: order.fulfillment_type,
          payment_method: order.payment_method,
          items: [
            {
              ...order.items[0],
              unitPrice: 999999,
              addons: [{ id: "bacon", quantity: 1 }, { id: "huevo", quantity: 1 }],
            },
          ],
        },
      }),
      ctx(order.code)
    );
    expect(res.status).toBe(200);
    const edited = (await J<{ order: Order }>(res)).order;
    // Denver doble 17.000 + bacon a su precio original 2.000 + huevo al precio nuevo 2.500
    expect(edited.items[0].unitPrice).toBe(21500);
    expect(edited.total).toBe(21500);
    // La etiqueta de agregados se re-arma, no se duplica
    expect(edited.items[0].comment.match(/\+ Bacon en tiras/g)?.length).toBe(1);
    expect(edited.items[0].comment).toContain("+ Huevo");

    // Restaura los precios para el resto de los tests
    await PATCH(req("/api/settings", { method: "PATCH", body: { addons: state.settings.addons }, cookie }));
  });

  it("restaurar una comanda reconstruye el precio desde base + agregados (no confía en unitPrice)", async () => {
    const { data } = await createOrder(
      { ...webBase, items: [{ productId: "blt", variantId: "simple", quantity: 1, addons: [{ id: "huevo" }] }] },
      "20.0.0.8"
    );
    const tampered = {
      ...data.order,
      items: [{ ...data.order.items[0], unitPrice: 1 }],
      total: 1,
    };
    const { POST } = await import("@/app/api/orders/restore/route");
    const res = await POST(req("/api/orders/restore", { method: "POST", cookie, body: { order: tampered } }));
    const restored = (await J<{ order: Order }>(res)).order;
    expect(restored.items[0].unitPrice).toBe(15500 + 2000);
    expect(restored.total).toBe(17500);
  });
});

describe("insumos por tipo", () => {
  const line = (p: Product, variantId: string, extra: Partial<OrderItem> = {}): OrderItem => {
    const v = p.variants.find((x) => x.id === variantId)!;
    return {
      productId: p.id,
      name: p.name,
      category: p.category,
      bread: p.bread,
      variantId: v.id,
      variantLabel: v.label,
      patties: v.patties,
      unitPrice: v.price,
      quantity: 1,
      comment: "",
      ...extra,
    };
  };

  it("cuenta medallones por tipo; el medallón extra hereda el tipo de su burger", () => {
    const medallon = { id: "medallon-extra", name: "Medallón extra con cheddar", unitPrice: 4500, quantity: 1, patties: 1, cheese_type: "cheddar" as const, cheese_quantity: 2 };
    const summary = calculateSuppliesSummary(
      [
        {
          items: [
            line(product("oklahoma"), "doble", { quantity: 2, addons: [medallon] }), // smash: (2+1)×2 = 6
            line(product("california"), "simple"), // blend: 1
            line(product("oslo"), "simple"), // pollo: 1
            line(product("inglesa"), "doble"), // lentejas: 2
            line(product("persa"), "triple"), // carne: 3
          ],
        },
        { items: [line(product("promo-otomana"), "combo")] }, // 2 Persas dobles: carne 4
      ],
      products
    );
    const byType = Object.fromEntries((summary.patties_by_type ?? []).map((e) => [e.name, e.quantity]));
    expect(byType).toEqual({ Smash: 6, Blend: 1, Pollo: 1, Lentejas: 2, Carne: 7 });
    expect(summary.total_patties).toBe(17);
  });

  it("cuenta cada queso por separado, descuenta los quitados y suma los agregados", () => {
    const cheddarExtra = { id: "cheddar-extra", name: "Extra cheddar en fetas", unitPrice: 3000, quantity: 1, patties: 0, cheese_type: "cheddar" as const, cheese_quantity: 2 };
    const summary = calculateSuppliesSummary(
      [
        {
          items: [
            line(product("sumeria"), "doble"), // azul: 1 por medallón → 2
            line(product("griega"), "simple"), // dambo: 2
            line(product("esparta"), "doble", { addons: [cheddarExtra] }), // cheddar: 4 + 2 = 6
            line(product("denver"), "simple", { removed_ingredients: ["Fetas de cheddar"], comment: "Sin cheddar" }), // 0
            line(product("macedonia"), "simple", { comment: "sin queso por favor" }), // 0
          ],
        },
      ],
      products
    );
    const byType = Object.fromEntries((summary.cheeses_by_type ?? []).map((e) => [e.name, e.quantity]));
    expect(byType).toEqual({ Cheddar: 6, Dambo: 2, "Queso azul": 2 });
    expect(summary.total_cheddar_slices).toBe(6);
  });

  it("cuenta los panes por tipo", () => {
    const summary = calculateSuppliesSummary(
      [{ items: [line(product("oklahoma"), "simple"), line(product("egipcia"), "simple"), line(product("paty-melt"), "doble"), line(product("cheese"), "simple")] }],
      products
    );
    const breads = Object.fromEntries(summary.breads.map((e) => [e.name, e.quantity]));
    expect(breads).toEqual({
      "Pan de Papa Martin's": 1,
      "Pan de Queso sin TACC": 1,
      "Pan de Molde": 1,
      "Pan de Papa": 1,
    });
  });
});

describe("Tarjeta / QR", () => {
  it("la tienda web no acepta tarjeta", async () => {
    const { res } = await createOrder(
      { ...webBase, payment_method: "card", items: [{ productId: "cheese", variantId: "simple", quantity: 1 }] },
      "20.0.0.9"
    );
    expect(res.status).toBe(400);
  });

  it("en mostrador se cobra con tarjeta y el cierre la separa: efectivo + transferencia + tarjeta = total", async () => {
    const pos = (payment_method: string, productId: string, variantId: string) =>
      createOrder({
        source: "pos",
        customer_name: "Mostrador",
        customer_phone: "",
        fulfillment_type: "pickup",
        payment_method,
        items: [{ productId, variantId, quantity: 1 }],
      });
    const card = (await pos("card", "cheese", "simple")).data.order;
    const cash = (await pos("cash", "denver", "doble")).data.order;
    const transfer = (await pos("transfer", "coca-cola", "unico")).data.order;
    expect(card.payment_method).toBe("card");
    expect(card.whatsapp_message).toContain("Tarjeta / QR");

    const { PATCH } = await import("@/app/api/orders/[code]/route");
    const { GET } = await import("@/app/api/state/route");
    // Deja como entregados solo estos tres (los de los tests anteriores siguen pendientes)
    for (const o of [card, cash, transfer]) {
      await PATCH(req(`/api/orders/${o.code}`, { method: "PATCH", body: { status: "completed" }, cookie }), ctx(o.code));
    }
    const state = await J<AppStateSnapshot>(await GET(req("/api/state", { cookie })));
    const open = state.orders.filter((o) => o.status === "completed" && !o.closure_id);
    expect(open.map((o) => o.code).sort()).toEqual([card, cash, transfer].map((o) => o.code).sort());

    const { POST } = await import("@/app/api/cash-closures/route");
    const res = await POST(req("/api/cash-closures", { method: "POST", cookie }));
    expect(res.status).toBe(201);
    const closure = (await J<{ closure: CashClosure }>(res)).closure;
    expect(closure.card_amount).toBe(card.total);
    expect(closure.cash_amount).toBe(cash.total);
    expect(closure.transfer_amount).toBe(transfer.total);
    expect(closure.cash_amount + closure.transfer_amount + (closure.card_amount ?? 0)).toBe(closure.total_amount);
  });

  it("un pedido web no puede pasar a tarjeta al editarlo", async () => {
    const { data } = await createOrder(
      { ...webBase, items: [{ productId: "cheese", variantId: "simple", quantity: 1 }] },
      "20.0.0.10"
    );
    const o = data.order;
    const { PUT } = await import("@/app/api/orders/[code]/route");
    const res = await PUT(
      req(`/api/orders/${o.code}`, {
        method: "PUT",
        cookie,
        body: {
          customer_name: o.customer_name,
          customer_phone: o.customer_phone,
          fulfillment_type: o.fulfillment_type,
          payment_method: "card",
          items: o.items,
        },
      }),
      ctx(o.code)
    );
    expect(res.status).toBe(400);
  });
});
