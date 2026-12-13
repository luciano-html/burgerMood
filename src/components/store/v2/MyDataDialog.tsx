"use client";

import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Sheet } from "@/components/shared/Sheet";
import type { Checkout } from "@/components/store/hooks/useCheckout";
import { Field } from "@/components/store/v2/fields";

/** No hay cuentas: los datos quedan guardados solo en este celular. */
export function MyDataDialog({ open, onClose, checkout }: { open: boolean; onClose: () => void; checkout: Checkout }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open) setSaved(false);
  }, [open]);

  return (
    <Sheet open={open} onClose={onClose} title="Mis datos" closeLabel="Cerrar mis datos">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          checkout.saveCustomer();
          setSaved(true);
        }}
        className="space-y-4 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <p className="text-sm text-ink-soft">Se guardan en este celular para completar tu próximo pedido.</p>
        <Field
          label="Tu nombre y apellido"
          autoComplete="name"
          value={checkout.customerName}
          onChange={(e) => checkout.setCustomerName(e.target.value)}
        />
        <Field
          label="WhatsApp de contacto"
          type="tel"
          autoComplete="tel"
          value={checkout.customerPhone}
          onChange={(e) => checkout.setCustomerPhone(e.target.value)}
        />
        <Field
          label="Dirección"
          autoComplete="street-address"
          value={checkout.address}
          onChange={(e) => checkout.setAddress(e.target.value)}
        />
        <button type="submit" className="mood-btn w-full">
          Guardar
        </button>
        <p role="status" className="flex items-center justify-center gap-2 text-sm font-bold empty:hidden">
          {saved && (
            <>
              <Check className="h-4 w-4" />
              Guardado
            </>
          )}
        </p>
      </form>
    </Sheet>
  );
}
