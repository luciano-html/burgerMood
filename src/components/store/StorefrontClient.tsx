"use client";

import React, { useState } from "react";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import { CartBar } from "@/components/store/CartBar";
import { CategoryNav } from "@/components/store/CategoryNav";
import { CheckoutDialog } from "@/components/store/CheckoutDialog";
import { Hero } from "@/components/store/Hero";
import { useStorefront, type MenuGroup } from "@/components/store/hooks/useStorefront";
import { MenuSection } from "@/components/store/MenuSection";
import { OrderLookupDialog } from "@/components/store/OrderLookupDialog";
import { ProductDialog } from "@/components/store/ProductDialog";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreShell } from "@/components/store/StoreShell";
import { Ticker } from "@/components/store/Ticker";
import type { AppStateSnapshot, Product } from "@/types/domain";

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
    restoreItem,
    completeOrder,
  } = useStorefront(initialState, "v1");
  const [detail, setDetail] = useState<{ productId: string; groupId: string } | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const tickerNames = groups
    .filter((g) => g.id === "premium" || g.id === "titulares")
    .flatMap((g) => g.products.map((p) => p.name));
  const detailProduct = products.find((p) => p.id === detail?.productId) ?? null;
  const siblings = groups.find((g) => g.id === detail?.groupId)?.products ?? [];

  const openDetail = (product: Product, group: MenuGroup) =>
    setDetail({ productId: product.id, groupId: group.id });

  return (
    <StoreShell className={cartCount > 0 ? "pb-24" : ""}>
      <Hero
        product={heroProduct}
        rawSettings={state.settings}
        isOpen={settings.is_open}
        onLookup={() => setLookupOpen(true)}
      />
      <Ticker names={tickerNames} />

      <main id="carta" className="on-ink bg-night pb-12 pt-10 md:pt-16">
        {groups.length === 0 ? (
          <p className="px-4 py-16 text-center text-surface">Todavía no hay productos en la carta.</p>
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
                  onOpen={openDetail}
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

      <CartBar count={cartCount} total={subtotal} onOpen={() => setCheckoutOpen(true)} />
      <OrderLookupDialog open={lookupOpen} onClose={() => setLookupOpen(false)} />
      <ProductDialog
        product={detailProduct}
        siblings={siblings}
        onNavigate={(productId) => setDetail((current) => current && { ...current, productId })}
        allProducts={products}
        settings={settings}
        onClose={() => setDetail(null)}
        onAddToCart={addToCart}
      />
      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        allProducts={products}
        onUpdateQty={updateQty}
        onRemoveItem={removeItem}
        onRestoreItem={restoreItem}
        settings={settings}
        onOrderCreated={(order) => {
          setCheckoutOpen(false);
          completeOrder(order);
        }}
      />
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
