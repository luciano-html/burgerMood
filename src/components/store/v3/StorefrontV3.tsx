"use client";

import React, { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import type { NewCartItem } from "@/components/store/cart";
import { BEST_SELLER_SLUGS } from "@/components/store/highlights";
import { useCheckout } from "@/components/store/hooks/useCheckout";
import { needsConfiguration } from "@/components/store/hooks/useProductConfigurator";
import { useStorefront } from "@/components/store/hooks/useStorefront";
import { OrderLookupDialog } from "@/components/store/OrderLookupDialog";
import { CartButton } from "@/components/store/v3/CartButton";
import { CartDrawer } from "@/components/store/v3/CartDrawer";
import { CheckoutV3 } from "@/components/store/v3/CheckoutV3";
import { HeaderV3 } from "@/components/store/v3/HeaderV3";
import { MenuV3 } from "@/components/store/v3/MenuV3";
import { ProductSheetV3 } from "@/components/store/v3/ProductSheetV3";
import { HeroV3, InfoV3 } from "@/components/store/v3/SectionsV3";
import { StoreShellV3 } from "@/components/store/v3/StoreShellV3";
import { buildWhatsappUrl } from "@/lib/whatsapp";
import type { AppStateSnapshot, Product } from "@/types/domain";

const MARQUEE = ["Burgers", "Delivery", "Promos", "Con papas", "Santo Tomé", "Retiro", "Burgers", "Delivery", "Promos", "Con papas"];

export function StorefrontV3({ initialState }: { initialState: AppStateSnapshot }) {
  const store = useStorefront(initialState, "v3");
  const { products, settings, groups, cart, cartCount, subtotal } = store;
  const [detailId, setDetailId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const checkout = useCheckout({
    cart,
    settings,
    onOrderCreated: (order) => {
      setCheckoutOpen(false);
      store.completeOrder(order);
    },
  });

  // En el celular el botón flotante taparía el «+» de las fichas: se corre mientras se ve la carta
  const [onMenu, setOnMenu] = useState(false);
  useEffect(() => {
    const menu = document.getElementById("carta");
    if (!menu) return;
    const observer = new IntersectionObserver((entries) => setOnMenu(entries[0].isIntersecting), {
      rootMargin: "-20% 0px -20% 0px",
    });
    observer.observe(menu);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!toast) return;
    setToastVisible(true);
    const timer = window.setTimeout(() => setToastVisible(false), 2000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const addItem = (item: NewCartItem) => {
    store.addToCart(item);
    setToast({ id: Date.now(), text: `${item.product.name} agregado` });
  };

  const quickAdd = (product: Product) => {
    if (needsConfiguration(product, settings)) return setDetailId(product.id);
    addItem({ product, variant: product.variants[0], quantity: 1, comment: "", removedIngredients: [], addons: [] });
  };

  // Destacados: el más vendido, la burger de la portada y la primera promo
  const featured = [
    products.find((p) => BEST_SELLER_SLUGS.includes(p.slug)),
    store.heroProduct,
    products.find((p) => p.category === "combos"),
  ].filter((p, i, list): p is Product => Boolean(p) && list.indexOf(p) === i);

  return (
    <StoreShellV3>
      <HeaderV3
        marquee={MARQUEE}
        onOrder={() =>
          cartCount > 0 ? setCartOpen(true) : document.getElementById("carta")?.scrollIntoView({ behavior: "smooth" })
        }
        onLookup={() => setLookupOpen(true)}
      />
      <HeroV3 product={store.heroProduct} rawSettings={store.state.settings} isOpen={settings.is_open} />
      <MenuV3
        groups={groups}
        featured={featured}
        allProducts={products}
        inCart={new Set(cart.map((i) => i.product.id))}
        isOpen={settings.is_open}
        onOpen={(product) => setDetailId(product.id)}
        onPlus={quickAdd}
      />
      <InfoV3 settings={settings} rawSettings={store.state.settings} onReport={() => setReportOpen(true)} />

      <p role="status" aria-live="polite" className="sr-only">
        {store.announcement}
      </p>
      <p
        aria-hidden="true"
        className={`v3-toast pointer-events-none fixed bottom-24 left-1/2 z-30 whitespace-nowrap rounded-full bg-ink px-4 py-2 text-sm font-bold text-surface shadow-float ${
          toastVisible ? "is-visible" : ""
        }`}
      >
        {toast?.text}
      </p>

      <a
        href={buildWhatsappUrl(settings.whatsapp_number, "")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Escribir al local por WhatsApp"
        className={`fixed right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-float transition-[transform,bottom,opacity,visibility] duration-200 hover:scale-105 active:scale-95 motion-reduce:transition-none ${
          cartCount > 0 ? "bottom-24" : "bottom-4"
        } ${onMenu ? "max-md:invisible max-md:scale-75 max-md:opacity-0" : ""}`}
      >
        <MessageCircle className="h-6 w-6" />
      </a>

      <CartButton count={cartCount} total={subtotal} onOpen={() => setCartOpen(true)} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        subtotal={subtotal}
        allProducts={products}
        isOpen={settings.is_open}
        onQty={store.updateQty}
        onRemove={store.removeItem}
        onRestore={store.restoreItem}
        onContinue={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />
      <ProductSheetV3
        product={products.find((p) => p.id === detailId) ?? null}
        allProducts={products}
        settings={settings}
        onClose={() => setDetailId(null)}
        onSubmit={addItem}
      />
      <CheckoutV3 open={checkoutOpen} onClose={() => setCheckoutOpen(false)} cart={cart} checkout={checkout} settings={settings} />
      <OrderLookupDialog open={lookupOpen} onClose={() => setLookupOpen(false)} />
      <ReportProblemDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        surface="tienda"
        section="Tienda (versión 3)"
        storeWhatsapp={settings.whatsapp_number}
      />
    </StoreShellV3>
  );
}
