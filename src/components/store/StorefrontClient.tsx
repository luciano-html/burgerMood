"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, PackageSearch, ShoppingBag } from "lucide-react";
import { Wordmark } from "@/components/BurgerMoodEmblem";
import { DeveloperCredit } from "@/components/DeveloperCredit";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import { cartKey, cartSubtotal, type CartItem, type NewCartItem } from "@/components/store/cart";
import { CheckoutDialog } from "@/components/store/CheckoutDialog";
import { BEST_SELLER_SLUGS, PREMIUM_LINE_SLUGS } from "@/components/store/highlights";
import { OrderLookupDialog } from "@/components/store/OrderLookupDialog";
import { ProductDialog } from "@/components/store/ProductDialog";
import { ProductStage } from "@/components/store/ProductStage";
import { ProductBadges } from "@/components/store/ProductVisuals";
import { ScrollTopButton } from "@/components/store/ScrollTopButton";
import { useAppState } from "@/hooks/useAppState";
import { doesProductIncludeFries } from "@/lib/burger-modules";
import { getDeliveryFromPrice } from "@/lib/delivery";
import { formatARS } from "@/lib/format";
import { rememberRecentOrder } from "@/lib/recent-orders";
import { buildTrackingPath } from "@/lib/site";
import { useEffectiveSettings } from "@/lib/use-store-open";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import type { AppStateSnapshot, Order, Product } from "@/types/domain";

interface MenuGroup {
  id: string;
  title: string;
  note?: string;
  products: Product[];
}

export function StorefrontClient({ initialState }: { initialState: AppStateSnapshot }) {
  const router = useRouter();
  const { state } = useAppState(initialState);
  const { products } = state;
  const settings = useEffectiveSettings(state.settings);

  const stageRef = useRef<HTMLElement>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [variantId, setVariantId] = useState("");
  const [customizingId, setCustomizingId] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const groups = useMemo<MenuGroup[]>(() => {
    const categories = settings.categories ?? [];
    const inCategory = (id: string) => products.filter((p) => p.category === id);
    const burgerIds = new Set(categories.filter((c) => c.pricing_mode === "burgers").map((c) => c.id));
    const premium = PREMIUM_LINE_SLUGS.flatMap((slug) =>
      products.filter((p) => p.slug === slug && burgerIds.has(p.category))
    );
    const list: MenuGroup[] = [
      { id: "combos", title: "Promos", products: inCategory("combos") },
      { id: "premium", title: "Línea Premium", products: premium },
    ];
    const rest = categories.filter((c) => c.id !== "combos");
    // «refuerzos» es heredada y puede no estar entre las categorías configuradas
    if (!rest.some((c) => c.id === "refuerzos")) {
      list.push({ id: "refuerzos", title: "Refuerzo del mes", products: inCategory("refuerzos") });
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
        products: items,
      });
    }
    return list.filter((g) => g.products.length > 0);
  }, [products, settings.categories, settings.burgers_section_title]);

  const menu = groups.flatMap((g) => g.products);
  const featured =
    menu.find((p) => p.is_available && BEST_SELLER_SLUGS.includes(p.slug)) ??
    menu.find((p) => p.is_available) ??
    menu[0];
  const picked = menu.find((p) => p.id === pickedId) ?? featured;
  const variant = picked?.variants.find((v) => v.id === variantId) ?? picked?.variants[0];

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  // WhatsApp del local sin el prefijo de país (549 / 54)
  const displayPhone = settings.whatsapp_number.replace(/\D/g, "").replace(/^549?/, "");

  const pick = (product: Product) => {
    setPickedId(product.id);
    setVariantId("");
    // En pantallas bajas el escenario no queda fijo: hay que llevar al cliente hasta él
    const stage = stageRef.current;
    if (stage && window.getComputedStyle(stage).position === "static") {
      stage.scrollIntoView({ block: "start" });
    }
  };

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

  const handleOrderCreated = (order: Order) => {
    setCart([]);
    setCheckoutOpen(false);
    rememberRecentOrder({ code: order.code, k: order.id, created_at: order.created_at });
    const waUrl = buildWhatsappUrl(settings.whatsapp_number, order.whatsapp_message);
    window.open(waUrl, "_blank", "noopener,noreferrer");
    router.push(buildTrackingPath(order.code, order.id));
  };

  return (
    <div className={`min-h-screen ${cartCount > 0 ? "pb-24" : ""}`}>
      <header className="mx-auto flex max-w-[1040px] items-center justify-between gap-3 px-4 py-2.5">
        <div className="min-w-0">
          <h1>
            <Wordmark className="text-2xl text-orange-deep" />
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-bold tabular-nums">
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${settings.is_open ? "bg-ink" : "bg-danger"}`}
            />
            {settings.is_open ? "Abierto" : "Cerrado ahora"}
            {displayPhone ? `: ${displayPhone}` : ""}
          </p>
        </div>
        <button type="button" onClick={() => setLookupOpen(true)} aria-haspopup="dialog" className="mood-btn-2 shrink-0">
          <PackageSearch className="h-4 w-4" />
          Mi pedido
        </button>
      </header>
      <div className="mood-diamonds mb-1.5" aria-hidden="true" />

      {!settings.is_open && (
        <div role="status" className="mx-auto mb-1.5 max-w-[1040px] px-4">
          <div className="flex items-start gap-3 rounded-xl bg-ink px-4 py-3 text-surface">
            <Clock className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="text-base font-bold">Ahora estamos cerrados</p>
              <p className="text-sm">{settings.closed_message || settings.schedule_label}</p>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1040px] min-[900px]:grid min-[900px]:grid-cols-[420px,1fr] min-[900px]:items-start min-[900px]:gap-6 min-[900px]:px-4">
        {picked && variant ? (
          <ProductStage
            ref={stageRef}
            product={picked}
            variant={variant}
            settings={settings}
            onVariantChange={setVariantId}
            onQuickAdd={() =>
              addToCart({ product: picked, variant, quantity: 1, comment: "", removedIngredients: [], addons: [] })
            }
            onCustomize={() => setCustomizingId(picked.id)}
          />
        ) : (
          <p className="px-4 py-12 text-center text-ink-soft">Todavía no hay productos en la carta.</p>
        )}

        <div className="min-w-0 px-4 min-[900px]:px-0">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`grupo-${group.id}`}>
              <h2 id={`grupo-${group.id}`} className="mood-name mb-2 mt-6 text-[1.375rem] text-orange-deep">
                {group.title}
              </h2>
              {group.note && <p className="-mt-1 mb-2 text-sm text-ink-soft">{group.note}</p>}
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 min-[900px]:grid-cols-2 min-[1040px]:grid-cols-3">
                {group.products.map((product) => {
                  const selected = product.id === picked?.id;
                  const lowest = Math.min(...product.variants.map((v) => v.price));
                  return (
                    <li key={product.id} className="flex">
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => pick(product)}
                        className={`flex min-h-16 w-full scroll-mt-[360px] flex-col items-start justify-center gap-1 rounded-xl border-2 px-3 py-2 text-left transition-colors duration-200 motion-reduce:transition-none min-[900px]:scroll-mt-4 ${
                          selected ? "border-orange-deep bg-orange-tint" : "border-line bg-surface hover:bg-sunken"
                        }`}
                      >
                        <span className="mood-name text-[1.125rem]">{product.name}</span>
                        <span className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft tabular-nums">
                          {product.is_available ? (
                            `${product.variants.length > 1 ? "desde " : ""}${formatARS(lowest)}`
                          ) : (
                            <strong className="text-danger">Agotado hoy</strong>
                          )}
                          <ProductBadges product={product} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <p className="mt-4 text-sm text-ink-soft tabular-nums">
            Envío desde {formatARS(getDeliveryFromPrice(settings))} · Retiro en el local sin cargo
          </p>
        </div>
      </main>

      <footer className="mt-10 pb-6 text-center text-sm text-ink-soft">
        <div className="mood-diamonds mb-5" aria-hidden="true" />
        <div className="px-4">
          <p>
            <Wordmark className="text-2xl text-ink" />
          </p>
          <p className="mt-2">{settings.pickup_address}</p>
          <p className="tabular-nums">{settings.schedule_label}</p>
          <p className="mt-2 flex flex-wrap items-center justify-center gap-x-5">
            <Link href="/privacidad" className="mood-link">
              Política de privacidad
            </Link>
            <button type="button" onClick={() => setReportOpen(true)} className="mood-link">
              ¿Algo no funciona? Avisanos
            </button>
          </p>
          <DeveloperCredit tone="store" className="mt-2" />
        </div>
      </footer>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {cartCount > 0 && (
        <div className="mood-cart-bar fixed inset-x-0 bottom-0 z-30 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            aria-haspopup="dialog"
            className="mood-btn mx-auto flex min-h-14 w-full max-w-[864px] justify-between shadow-float"
          >
            <span className="inline-flex items-center gap-2.5">
              <span
                key={cartCount}
                className="mood-pop inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-ink px-1.5 text-sm text-surface tabular-nums"
              >
                {cartCount}
              </span>
              <ShoppingBag className="h-5 w-5" />
              Ver mi pedido
            </span>
            <span className="tabular-nums">{formatARS(cartSubtotal(cart))}</span>
          </button>
        </div>
      )}

      <ScrollTopButton raised={cartCount > 0} />
      <OrderLookupDialog open={lookupOpen} onClose={() => setLookupOpen(false)} />
      <ProductDialog
        product={products.find((p) => p.id === customizingId) ?? null}
        initialVariantId={variant?.id}
        allProducts={products}
        settings={settings}
        onClose={() => setCustomizingId(null)}
        onAddToCart={addToCart}
      />
      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        onUpdateQty={updateQty}
        onRemoveItem={(key) => setCart((prev) => prev.filter((item) => item.key !== key))}
        settings={settings}
        onOrderCreated={handleOrderCreated}
      />
      <ReportProblemDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        surface="tienda"
        section="Tienda"
        storeWhatsapp={settings.whatsapp_number}
      />
    </div>
  );
}
