import { addonsUnitTotal, resolveOrderItemAddons } from "@/lib/addons";
import type { OrderItemAddon, Product, ProductVariant, StoreSettings } from "@/types/domain";

export interface CartItem {
  key: string;
  product: Product;
  variant: ProductVariant;
  quantity: number;
  comment: string;
  removedIngredients: string[];
  addons: OrderItemAddon[];
}

export type NewCartItem = Omit<CartItem, "key">;

/** Mismo producto con distintos agregados, quitas o comentario = líneas separadas. */
export function cartKey(item: NewCartItem): string {
  const addons = item.addons
    .map((a) => `${a.id}x${a.quantity}`)
    .sort()
    .join("|");
  const removed = [...item.removedIngredients].sort().join("|");
  return [item.product.id, item.variant.id, removed, addons, item.comment].join("__");
}

/** Informativo: el servidor recalcula el precio al crear el pedido. */
export function cartUnitPrice(item: Pick<CartItem, "variant" | "addons">): number {
  return item.variant.price + addonsUnitTotal(item.addons);
}

export function cartSubtotal(cart: CartItem[]): number {
  return cart.reduce((total, item) => total + cartUnitPrice(item) * item.quantity, 0);
}

export const CART_STORAGE_KEY = "cb_cart_v1";
/** Un carrito viejo ya no es el pedido de esta noche. */
export const CART_TTL_MS = 6 * 60 * 60 * 1000;

/** Se guardan ids y cantidades: precios y nombres salen siempre de la carta vigente. */
export function serializeCart(cart: CartItem[], now = Date.now()): string {
  return JSON.stringify({
    savedAt: now,
    items: cart.map((item) => ({
      productId: item.product.id,
      variantId: item.variant.id,
      quantity: item.quantity,
      comment: item.comment,
      removedIngredients: item.removedIngredients,
      addons: item.addons.map((a) => ({ id: a.id, quantity: a.quantity })),
    })),
  });
}

interface SavedLine {
  productId: string;
  variantId: string;
  quantity: number;
  comment: string;
  removedIngredients: string[];
  addons: { id: string; quantity: number }[];
}

/** Recupera lo que sigue disponible. Una línea cuyos agregados ya no valen se descarta entera. */
export function restoreCart(
  raw: string | null,
  products: Product[],
  settings: Pick<StoreSettings, "addons" | "categories">,
  now = Date.now()
): CartItem[] {
  if (!raw) return [];
  try {
    const saved = JSON.parse(raw) as { savedAt: number; items: SavedLine[] };
    if (now - saved.savedAt > CART_TTL_MS) return [];
    return saved.items.flatMap((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      const variant = product?.variants.find((v) => v.id === entry.variantId);
      const quantity = Math.floor(Number(entry.quantity));
      if (!product?.is_available || !variant || !(quantity > 0)) return [];
      // Un agregado que dejó de estar disponible hace fallar solo su línea
      let addons: OrderItemAddon[];
      try {
        addons = resolveOrderItemAddons(product, entry.addons, settings.addons, settings.categories) ?? [];
      } catch {
        return [];
      }
      const item: NewCartItem = {
        product,
        variant,
        quantity: Math.min(quantity, 30),
        comment: String(entry.comment ?? ""),
        removedIngredients: entry.removedIngredients ?? [],
        addons,
      };
      return [{ ...item, key: cartKey(item) }];
    });
  } catch {
    return [];
  }
}
