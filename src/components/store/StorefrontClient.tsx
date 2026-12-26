"use client";

import React, { useState } from "react";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import { BackToTop } from "@/components/store/BackToTop";
import { BurgerField } from "@/components/store/BurgerField";
import { CartBar } from "@/components/store/CartBar";
import { CategoryNav } from "@/components/store/CategoryNav";
import type { HeroStickerId } from "@/components/store/hero-stickers";
import { Hero } from "@/components/store/Hero";
import { useCheckout } from "@/components/store/hooks/useCheckout";
import { useStorefront } from "@/components/store/hooks/useStorefront";
import { MenuSection } from "@/components/store/MenuSection";
import { OrderLookupDialog } from "@/components/store/OrderLookupDialog";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreShell } from "@/components/store/StoreShell";
import { CartDrawer } from "@/components/store/shared/CartDrawer";
import { CheckoutFlow } from "@/components/store/shared/Checkout";
import { ProductSheet } from "@/components/store/shared/ProductSheet";
import "@/app/tienda-comun.css";
import "@/app/tienda-v1.css";
import type { AppStateSnapshot } from "@/types/domain";

/** El detalle, el carrito y el checkout son los compartidos, con las mismas letras que la carta (tienda-v1.css). */
const COMMON_FONTS = {
  "--font-tc": "var(--font-body)",
  "--font-tc-display": "var(--font-carta-display)",
} as React.CSSProperties;

export function StorefrontClient({ initialState, heroSticker }: { initialState: AppStateSnapshot; heroSticker: HeroStickerId }) {
  const {
    state,
    products,
    settings,
    groups,
    burgerNames,
    cart,
    cartCount,
    subtotal,
    announcement,
    addToCart,
    updateQty,
    removeItem,
    completeOrder,
  } = useStorefront(initialState, "v1");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const checkout = useCheckout({
    cart,
    settings,
    onOrderCreated: (order) => {
      setCheckoutOpen(false);
      completeOrder(order);
    },
  });

  const detailProduct = products.find((p) => p.id === detailId) ?? null;

  return (
    <StoreShell brand floatingToggle={false} className={`tienda-v1 ${cartCount > 0 ? "pb-24" : ""}`}>
      <Hero
        rawSettings={state.settings}
        isOpen={settings.is_open}
        onLookup={() => setLookupOpen(true)}
        allWithFries={groups.some((g) => g.note)}
        burgerNames={burgerNames}
        sticker={heroSticker}
      />

      <main id="carta" className="carta on-ink relative isolate bg-carta pb-12 pt-10 dark:bg-night md:pt-16">
        {groups.length === 0 ? (
          <p className="px-4 py-16 text-center text-ink dark:text-surface">Todavía no hay productos en la carta.</p>
        ) : (
          <>
            <BurgerField />
            <CategoryNav groups={groups} />
            <div className="v1-wrap">
              {groups.map((group, index) => (
                <MenuSection
                  key={group.id}
                  group={group}
                  number={index + 1}
                  allProducts={products}
                  onOpen={(product) => setDetailId(product.id)}
                />
              ))}
            </div>
          </>
        )}
      </main>

      <StoreFooter settings={settings} onReport={() => setReportOpen(true)} />

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <BackToTop aboveCart={cartCount > 0} />
      <CartBar count={cartCount} total={subtotal} onOpen={() => setCartOpen(true)} />
      <OrderLookupDialog open={lookupOpen} onClose={() => setLookupOpen(false)} />
      <div className="tienda-comun contents" style={COMMON_FONTS}>
        <ProductSheet
          product={detailProduct}
          allProducts={products}
          settings={settings}
          onClose={() => setDetailId(null)}
          onSubmit={addToCart}
        />
        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          cart={cart}
          subtotal={subtotal}
          allProducts={products}
          isOpen={settings.is_open}
          onQty={updateQty}
          onRemove={removeItem}
          onContinue={() => {
            setCartOpen(false);
            setCheckoutOpen(true);
          }}
        />
        <CheckoutFlow
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          cart={cart}
          checkout={checkout}
          settings={settings}
        />
      </div>
      <ReportProblemDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        surface="tienda"
        section="Tienda"
        storeWhatsapp={settings.whatsapp_number}
      />
    </StoreShell>
  );
}
