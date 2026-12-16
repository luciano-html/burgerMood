"use client";

import React, { useState } from "react";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import { CartBar } from "@/components/store/CartBar";
import { CategoryNav } from "@/components/store/CategoryNav";
import { Hero } from "@/components/store/Hero";
import { useCheckout } from "@/components/store/hooks/useCheckout";
import { useStorefront } from "@/components/store/hooks/useStorefront";
import { MenuSection } from "@/components/store/MenuSection";
import { OrderLookupDialog } from "@/components/store/OrderLookupDialog";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreShell } from "@/components/store/StoreShell";
import { Ticker } from "@/components/store/Ticker";
import { CartDrawer } from "@/components/store/shared/CartDrawer";
import { CheckoutFlow } from "@/components/store/shared/Checkout";
import { ProductSheet } from "@/components/store/shared/ProductSheet";
import "@/app/tienda-comun.css";
import type { AppStateSnapshot } from "@/types/domain";

/** El detalle, el carrito y el checkout son los de la versión 3, con las letras de esta. */
const COMMON_FONTS = {
  "--font-tc": "var(--font-body)",
  "--font-tc-display": "var(--font-poster)",
} as React.CSSProperties;

export function StorefrontClient({ initialState }: { initialState: AppStateSnapshot }) {
  const {
    state,
    products,
    settings,
    groups,
    heroProduct,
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

  const tickerNames = groups
    .filter((g) => g.id === "premium" || g.id === "titulares")
    .flatMap((g) => g.products.map((p) => p.name));
  const detailProduct = products.find((p) => p.id === detailId) ?? null;

  return (
    <StoreShell className={cartCount > 0 ? "pb-24" : ""}>
      <Hero
        product={heroProduct}
        rawSettings={state.settings}
        isOpen={settings.is_open}
        onLookup={() => setLookupOpen(true)}
        allWithFries={groups.some((g) => g.note)}
      />
      <Ticker names={tickerNames} />

      <main id="carta" className="carta on-ink bg-carta pb-12 pt-10 dark:bg-night md:pt-16">
        {groups.length === 0 ? (
          <p className="px-4 py-16 text-center text-ink dark:text-surface">Todavía no hay productos en la carta.</p>
        ) : (
          <>
            <CategoryNav groups={groups} />
            <div className="mx-auto max-w-[1120px] px-4">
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
