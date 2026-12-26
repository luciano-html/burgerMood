"use client";

import React, { useState } from "react";
import { ReportProblemDialog } from "@/components/ReportProblemDialog";
import type { CartItem, NewCartItem } from "@/components/store/cart";
import { useCheckout } from "@/components/store/hooks/useCheckout";
import { needsConfiguration } from "@/components/store/hooks/useProductConfigurator";
import { useStorefront } from "@/components/store/hooks/useStorefront";
import { BackToTop } from "@/components/store/BackToTop";
import { OrderLookupDialog } from "@/components/store/OrderLookupDialog";
import { FooterV2 } from "@/components/store/v2/FooterV2";
import { HeaderV2 } from "@/components/store/v2/HeaderV2";
import { HeroV2 } from "@/components/store/v2/HeroV2";
import { HowToOrder } from "@/components/store/v2/HowToOrder";
import { MenuV2 } from "@/components/store/v2/MenuV2";
import { MyDataDialog } from "@/components/store/v2/MyDataDialog";
import { ProductSheetV2 } from "@/components/store/v2/ProductSheetV2";
import { StoreShellV2 } from "@/components/store/v2/StoreShellV2";
import { CartButton } from "@/components/store/shared/CartButton";
import { CartDrawer } from "@/components/store/shared/CartDrawer";
import { CheckoutFlow } from "@/components/store/shared/Checkout";
import "@/app/tienda-comun.css";
import type { AppStateSnapshot, Product } from "@/types/domain";

/** El carrito y el checkout son los de la versión 3, con sus movimientos y la letra de esta. */
const CHECKOUT_FONTS = {
  "--font-tc": "var(--font-v2)",
  "--font-tc-display": "var(--font-v2-display)",
} as React.CSSProperties;

export function StorefrontV2({ initialState }: { initialState: AppStateSnapshot }) {
  const store = useStorefront(initialState, "v2");
  const { products, settings, groups, cart, cartCount, subtotal } = store;
  const [detail, setDetail] = useState<{ productId: string; editing: CartItem | null } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const checkout = useCheckout({
    cart,
    settings,
    onOrderCreated: (order) => {
      setCheckoutOpen(false);
      store.completeOrder(order);
    },
  });

  const detailProduct = products.find((p) => p.id === detail?.productId) ?? null;
  const allWithFries = groups.some((g) => g.note);

  const quickAdd = (product: Product) => {
    if (needsConfiguration(product, settings)) return setDetail({ productId: product.id, editing: null });
    store.addToCart({ product, variant: product.variants[0], quantity: 1, comment: "", removedIngredients: [], addons: [] });
  };

  const submitDetail = (item: NewCartItem) => {
    // Al editar, la línea vieja se reemplaza por la nueva
    if (detail?.editing) store.removeItem(detail.editing.key);
    store.addToCart(item);
  };

  return (
    <StoreShellV2 floatingToggle={false} className={cartCount > 0 ? "pb-24" : ""}>
      <HeaderV2 settings={settings} onOrders={() => setLookupOpen(true)} onMyData={() => setDataOpen(true)} />

      <div className="mx-auto max-w-[1120px] px-4 pt-4">
        <HeroV2
          product={store.heroProduct}
          rawSettings={store.state.settings}
          isOpen={settings.is_open}
          allWithFries={allWithFries}
        />
      </div>

      {/* La carta va de borde a borde: clara de día, negra en modo oscuro */}
      <div className="carta corte-diagonal on-ink mt-16 bg-carta pb-12 dark:bg-night">
        <div className="mx-auto max-w-[1120px] px-4">
          <MenuV2
            groups={groups}
            allProducts={products}
            isOpen={settings.is_open}
            onOpen={(product) => setDetail({ productId: product.id, editing: null })}
            onPlus={quickAdd}
          />
        </div>
      </div>

      <div className="mx-auto max-w-[1120px] px-4">
        <div className="pt-10">
          <HowToOrder />
        </div>
        <FooterV2 settings={settings} onReport={() => setReportOpen(true)} />
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {store.announcement}
      </p>

      <BackToTop aboveCart={cartCount > 0} />
      <div className="tienda-comun contents" style={CHECKOUT_FONTS}>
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
          onEdit={(item) => {
            setCartOpen(false);
            setDetail({ productId: item.product.id, editing: item });
          }}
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
      <ProductSheetV2
        product={detailProduct}
        editing={detail?.editing ?? null}
        allProducts={products}
        settings={settings}
        onClose={() => setDetail(null)}
        onSubmit={submitDetail}
      />
      <MyDataDialog open={dataOpen} onClose={() => setDataOpen(false)} checkout={checkout} />
      <OrderLookupDialog open={lookupOpen} onClose={() => setLookupOpen(false)} />
      <ReportProblemDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        surface="tienda"
        section="Tienda (versión 2)"
        storeWhatsapp={settings.whatsapp_number}
      />
    </StoreShellV2>
  );
}
