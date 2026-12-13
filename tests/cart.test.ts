import { describe, expect, it } from "vitest";
import { CART_TTL_MS, cartKey, restoreCart, serializeCart, type CartItem } from "@/components/store/cart";
import { INITIAL_PRODUCTS, INITIAL_SETTINGS } from "@/data/initial-catalog";

const product = INITIAL_PRODUCTS.find((p) => p.id === "cheese")!;
const base = {
  product,
  variant: product.variants[1],
  quantity: 2,
  comment: "bien cocida",
  removedIngredients: ["Cheddar"],
  addons: [],
};
const cart: CartItem[] = [{ ...base, key: cartKey(base) }];
const now = 1_000_000;

describe("carrito guardado", () => {
  it("vuelve igual después de recargar", () => {
    expect(restoreCart(serializeCart(cart, now), INITIAL_PRODUCTS, INITIAL_SETTINGS, now)).toEqual(cart);
  });

  it("toma el precio de la carta vigente, no el guardado", () => {
    const changed = INITIAL_PRODUCTS.map((p) =>
      p.id === product.id ? { ...p, variants: p.variants.map((v) => ({ ...v, price: v.price + 100 })) } : p
    );
    const [item] = restoreCart(serializeCart(cart, now), changed, INITIAL_SETTINGS, now);
    expect(item.variant.price).toBe(base.variant.price + 100);
  });

  it("se vence y descarta lo agotado, lo desconocido y la basura", () => {
    const raw = serializeCart(cart, now);
    expect(restoreCart(raw, INITIAL_PRODUCTS, INITIAL_SETTINGS, now + CART_TTL_MS + 1)).toEqual([]);
    const soldOut = INITIAL_PRODUCTS.map((p) => ({ ...p, is_available: false }));
    expect(restoreCart(raw, soldOut, INITIAL_SETTINGS, now)).toEqual([]);
    expect(restoreCart(raw, [], INITIAL_SETTINGS, now)).toEqual([]);
    expect(restoreCart("{rota", INITIAL_PRODUCTS, INITIAL_SETTINGS, now)).toEqual([]);
  });
});
