"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CART_STORAGE_KEY,
  cartKey,
  cartSubtotal,
  restoreCart,
  serializeCart,
  type CartItem,
  type NewCartItem,
} from "@/components/store/cart";
import { HERO_SLUG, PREMIUM_LINE_SLUGS } from "@/components/store/highlights";
import { isCutout } from "@/components/store/ProductVisuals";
import { useAppState } from "@/hooks/useAppState";
import { doesProductIncludeFries } from "@/lib/burger-modules";
import { rememberDemo, type DemoVersion } from "@/lib/demo-version";
import { rememberRecentOrder } from "@/lib/recent-orders";
import { buildTrackingPath } from "@/lib/site";
import { useEffectiveSettings } from "@/lib/use-store-open";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import type { AppStateSnapshot, Order, Product } from "@/types/domain";

export interface MenuGroup {
  id: string;
  title: string;
  note?: string;
  compact: boolean;
  products: Product[];
}

/** Categorías que llevan la foto grande, además de las hamburguesas. */
const BIG_CATEGORIES = ["combos", "papas", "refuerzos"];

/** Todo lo que una tienda necesita saber, sin decidir cómo se ve. Lo usan las dos versiones. */
export function useStorefront(initialState: AppStateSnapshot, version: DemoVersion) {
  const router = useRouter();
  // La carta cambia poco: 30 s alcanzan (el servidor igual valida horario, stock y precios al pedir)
  const { state } = useAppState(initialState, false, { intervalMs: 30_000, pauseWhenHidden: true });
  const { products } = state;
  const settings = useEffectiveSettings(state.settings);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartRestored, setCartRestored] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  // El seguimiento se ve con el estilo de la última tienda visitada
  useEffect(() => rememberDemo(version), [version]);

  // El carrito sobrevive a recargar y a saltar a Instagram o WhatsApp
  useEffect(() => {
    if (cartRestored) return;
    try {
      setCart(restoreCart(window.localStorage.getItem(CART_STORAGE_KEY), products, settings));
    } catch {
      // Sin storage se arranca vacío
    }
    setCartRestored(true);
  }, [cartRestored, products, settings]);

  useEffect(() => {
    if (!cartRestored) return;
    try {
      if (cart.length === 0) window.localStorage.removeItem(CART_STORAGE_KEY);
      else window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(cart));
    } catch {
      // Sin storage el carrito vive solo en memoria
    }
  }, [cart, cartRestored]);

  const groups = useMemo<MenuGroup[]>(() => {
    const categories = settings.categories ?? [];
    const inCategory = (id: string) => products.filter((p) => p.category === id);
    const burgerIds = new Set(categories.filter((c) => c.pricing_mode === "burgers").map((c) => c.id));
    const premium = PREMIUM_LINE_SLUGS.flatMap((slug) =>
      products.filter((p) => p.slug === slug && burgerIds.has(p.category))
    );
    const list: MenuGroup[] = [
      { id: "combos", title: "Promos", compact: false, products: inCategory("combos") },
      { id: "premium", title: "Línea Premium", compact: false, products: premium },
    ];
    const rest = categories.filter((c) => c.id !== "combos");
    // «refuerzos» es heredada y puede no estar entre las categorías configuradas
    if (!rest.some((c) => c.id === "refuerzos")) {
      list.push({ id: "refuerzos", title: "Refuerzo del mes", compact: false, products: inCategory("refuerzos") });
    }
    for (const category of rest) {
      const items = inCategory(category.id).filter((p) => !premium.includes(p));
      list.push({
        id: category.id,
        title: category.id === "titulares" ? settings.burgers_section_title || category.name : category.name,
        note:
          burgerIds.has(category.id) && items.every((p) => doesProductIncludeFries(p, categories))
            ? "Todas vienen con papas."
            : undefined,
        compact: !burgerIds.has(category.id) && !BIG_CATEGORIES.includes(category.id),
        products: items,
      });
    }
    return list.filter((g) => g.products.length > 0);
  }, [products, settings.categories, settings.burgers_section_title]);

  // Los nombres de todas las burgers, en el orden de la carta: los recorre la cinta del hero
  const burgerNames = useMemo(() => {
    const burgerIds = new Set(
      (settings.categories ?? []).filter((c) => c.pricing_mode === "burgers").map((c) => c.id)
    );
    const names = groups
      .flatMap((g) => g.products)
      .filter((p) => burgerIds.has(p.category) && !p.combo_items?.length)
      .map((p) => p.name.trim().toUpperCase())
      .filter(Boolean);
    return Array.from(new Set(names));
  }, [groups, settings.categories]);

  const cutoutBurgers =products.filter((p) => isCutout(p.image_url) && !p.combo_items?.length && p.is_available);
  const heroProduct = cutoutBurgers.find((p) => p.slug === HERO_SLUG) ?? cutoutBurgers[0];

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const addToCart = (item: NewCartItem) => {
    const key = cartKey(item);
    setCart((prev) =>
      prev.some((i) => i.key === key)
        ? prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + item.quantity } : i))
        : [...prev, { ...item, key }]
    );
    setAnnouncement(`${item.product.name} agregado al pedido.`);
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (key: string) => setCart((prev) => prev.filter((item) => item.key !== key));

  /** El pedido ya está guardado en el servidor: se abre WhatsApp y se pasa al seguimiento. */
  const completeOrder = (order: Order) => {
    setCart([]);
    rememberDemo(version);
    rememberRecentOrder({ code: order.code, k: order.id, created_at: order.created_at });
    const waUrl = buildWhatsappUrl(settings.whatsapp_number, order.whatsapp_message);
    // Si el navegador lo bloquea, el seguimiento tiene el botón para mandarlo a mano
    window.open(waUrl, "_blank", "noopener,noreferrer");
    router.push(buildTrackingPath(order.code, order.id));
  };

  return {
    state,
    products,
    settings,
    groups,
    burgerNames,
    heroProduct,
    cart,
    cartCount,
    subtotal: cartSubtotal(cart),
    announcement,
    addToCart,
    updateQty,
    removeItem,
    completeOrder,
  };
}
