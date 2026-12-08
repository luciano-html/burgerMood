import { addonsUnitTotal } from "@/lib/addons";
import type { OrderItemAddon, Product, ProductVariant } from "@/types/domain";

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
