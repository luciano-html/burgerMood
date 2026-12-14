"use client";

import React from "react";
import type { Tables } from "@/components/admin/hooks/useTables";
import { OpenTableDialog, TableSessionSheet } from "@/components/admin/TableSessionSheet";
import type { Product, StoreSettings } from "@/types/domain";

/** «Abrir mesa» y la cuenta de la mesa, con la grilla que sea. */
export function TableDialogs({ tables, products, settings }: { tables: Tables; products: Product[]; settings: StoreSettings }) {
  const { opening, setOpening, sessionId, setSessionId, details, load, freeTables, changed, onRefresh, onUnauthorized } =
    tables;
  return (
    <>
      <OpenTableDialog
        table={opening}
        onClose={() => setOpening(null)}
        onUnauthorized={onUnauthorized}
        onOpened={(id) => {
          setOpening(null);
          void onRefresh().then(() => load(id));
          setSessionId(id);
          void load(id);
        }}
      />

      <TableSessionSheet
        sessionId={sessionId}
        detail={sessionId ? (details[sessionId] ?? null) : null}
        freeTables={freeTables}
        products={products}
        settings={settings}
        onClose={() => setSessionId(null)}
        onChanged={changed}
        onUnauthorized={onUnauthorized}
      />
    </>
  );
}
