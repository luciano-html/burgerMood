// Carga datos de demo en la base LOCAL (hora pico). Se niega a correr contra Supabase.
// 1) Levantar `next dev -p 3000` con las variables de Supabase vacías y CB_DATA_DIR en una carpeta vacía.
// 2) node scripts/seed-demo.mjs <esa carpeta>
// PIN del dueño: el inicial de desarrollo. PIN del mozo de la demo: WAITER_PIN.
import { readFileSync, writeFileSync } from "node:fs";
const B = "http://localhost:3000";
const WAITER_PIN = "654321";
let cookie = "";
async function api(path, method = "GET", body) {
  const res = await fetch(B + path, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie, Origin: B },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} ${res.status} ${data.error ?? ""}`);
  return data;
}

const state = await api("/api/state");
if (state.mode !== "local") throw new Error("Solo para la base local");
await api("/api/admin/auth", "POST", { pin: "2022" });

await api("/api/settings", "PATCH", { waiter_pin: WAITER_PIN });
await api("/api/admin/auth", "POST", { pin: "2022" });

const product = (id) => state.products.find((p) => p.id === id);
const item = (id, size = "doble", quantity = 1, extra = {}) => {
  const p = product(id);
  const v = p.variants.find((x) => x.id === size) ?? p.variants[0];
  return { productId: id, variantId: v.id, quantity, ...extra };
};
const drink = state.products.find((p) => p.category === "bebidas").id;

const order = async (name, phone, type, items, opts = {}) => {
  const { order: o } = await api("/api/orders", "POST", {
    customer_name: name,
    customer_phone: phone,
    fulfillment_type: type,
    address: type === "delivery" ? opts.address : null,
    address_notes: opts.notes ?? null,
    payment_method: opts.pay ?? "transfer",
    cash_tendered: opts.cash ?? null,
    source: opts.pos ? "pos" : undefined,
    items,
  });
  return o;
};
const patch = (o, body) => api(`/api/orders/${o.code}`, "PATCH", body);
const advance = async (o, { zone, confirm = true, status = [] } = {}) => {
  if (zone) await patch(o, { delivery_zone_id: zone });
  if (confirm && !o.wsp_confirmed) await patch(o, { wsp_confirmed: true });
  for (const s of status) await patch(o, { status: s });
};

// Turno anterior: entra en un cierre de caja
for (const [name, phone, items, pay] of [
  ["Rocío Paz", "3425550101", [item("cheese", "doble", 2)], "cash"],
  ["Martín Sosa", "3425550102", [item("persa", "simple"), item(drink)], "transfer"],
  ["Lucía Bravo", "3425550103", [item("promo-otomana")], "card"],
]) {
  const o = await order(name, phone, "pickup", items, { pos: true, pay });
  await advance(o, { status: ["preparing", "ready_pickup", "completed"] });
}
const closed = await api("/api/tables", "POST", { table_id: "mesa-8", guests: 4 });
const r = await api(`/api/tables/${closed.session.id}`, "POST", { action: "add_round", items: [item("blt", "doble", 4), item(drink, "", 4)] });
await api(`/api/tables/${closed.session.id}`, "POST", { action: "serve_round", code: r.round.code });
const detail = await api(`/api/tables/${closed.session.id}`);
const total = detail.total ?? detail.session?.total;
await api(`/api/tables/${closed.session.id}`, "POST", { action: "close", payments: [{ method: "cash", amount: 20000 }, { method: "transfer", amount: total - 20000 }] });
await api("/api/cash-closures", "POST");

// Entregados del turno actual
for (const [name, phone, id, pay] of [["Bruno Díaz", "3425550104", "oklahoma", "cash"], ["Sofía Luna", "3425550105", "crispy", "transfer"]]) {
  const o = await order(name, phone, "pickup", [item(id)], { pos: true, pay });
  await advance(o, { status: ["preparing", "ready_pickup", "completed"] });
}
// Para retirar
const ready = await order("Nicolás Vera", "3425550106", "pickup", [item("denver", "triple")], { pos: true, pay: "cash" });
await advance(ready, { status: ["preparing", "ready_pickup"] });
// En reparto
const d1 = await order("Camila Ríos", "3425550107", "delivery", [item("macedonia"), item(drink)], { address: "Avenida 7 de Marzo 1840", cash: 40000, pay: "cash" });
await advance(d1, { zone: "zona-2", status: ["preparing", "delivering"] });
const d2 = await order("Julián Ferreyra", "3425550108", "delivery", [item("california", "doble", 2)], { address: "Sarmiento 2210" });
await advance(d2, { zone: "zona-4", status: ["preparing", "delivering"] });
// En cocina
const k1 = await order("Valentina Ortiz", "3425550109", "delivery", [item("promo-leonidas"), item("papas-fritas", "")], { address: "Mitre 455", notes: "Timbre 2" });
await advance(k1, { zone: "zona-1", status: ["preparing"] });
const k2 = await order("Tomás Aguirre", "3425550110", "pickup", [item("sumeria", "doble", 1, { comment: "bien cocida" })], { pos: true, pay: "card" });
await advance(k2, { status: ["preparing"] });
const k3 = await order("Emma Cabrera", "3425550111", "delivery", [item("tramposa", "doble", 3)], { address: "9 de Julio 1122" });
await advance(k3, { zone: "zona-3", status: ["preparing"] });
// Pendientes
const p1 = await order("Franco Medina", "3425550112", "delivery", [item("cheese-bacon", "triple", 2, { removed_ingredients: ["Bacon"] }), item(drink, "", 2)], { address: "Belgrano 980", notes: "Casa de rejas negras" });
await order("Agustina Rey", "3425550113", "pickup", [item("oslo", "simple"), item("aros-cebolla", "")], { pay: "cash", cash: 30000 });
const p3 = await order("Lautaro Gómez", "3425550114", "delivery", [item("persa", "triple")], { address: "Santa Fe 3021" });
await patch(p3, { delivery_zone_id: "zona-2" });
await order("Pilar Acosta", "3425550115", "delivery", [item("griega"), item("inglesa")], { address: "Libertad 640" });

// Mesas abiertas
const open = async (table_id, guests, rounds) => {
  const { session } = await api("/api/tables", "POST", { table_id, guests });
  const codes = [];
  for (const items of rounds) codes.push((await api(`/api/tables/${session.id}`, "POST", { action: "add_round", items })).round.code);
  return { session, codes };
};
await open("mesa-1", 2, [[item("cheese", "doble", 2)]]);
const m3 = await open("mesa-3", 4, [[item("esparta", "doble", 3), item("infantil", "", 1)]]);
await api(`/api/tables/${m3.session.id}`, "POST", { action: "serve_round", code: m3.codes[0] });
await api(`/api/tables/${m3.session.id}`, "POST", { action: "request_bill" });
const m5 = await open("mesa-5", 3, [[item("paty-melt", "doble", 2)], [item("papas-fritas", ""), item(drink, "", 3)]]);
await api(`/api/tables/${m5.session.id}`, "POST", { action: "serve_round", code: m5.codes[0] });

// Antigüedades distintas, para que se note qué está atrasado
const file = `${process.argv[2]}/demo-db.json`;
const db = JSON.parse(readFileSync(file, "utf8"));
const now = Date.now();
const age = { [p1.code]: 2, "Agustina Rey": 6, "Lautaro Gómez": 11, "Pilar Acosta": 19 };
db.orders.forEach((o, i) => {
  const minutes = age[o.code] ?? age[o.customer_name] ?? 4 + ((i * 7) % 38);
  o.created_at = new Date(now - minutes * 60000).toISOString();
  o.updated_at = o.created_at;
});
writeFileSync(file, JSON.stringify(db, null, 2));
console.log("listo:", db.orders.length, "pedidos,", (db.table_sessions ?? []).length, "cuentas de mesa,", (db.cash_closures ?? []).length, "cierres");
