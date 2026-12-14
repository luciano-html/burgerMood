"use client";

import React from "react";
import { Sheet } from "@/components/shared/Sheet";
import { OrderDetail } from "@/components/panel/shared/OrderDetail";
import type { Panel } from "@/components/panel/shared/usePanel";
import type { Order } from "@/types/domain";

/** Detalle de un pedido en panel lateral (computadora) u hoja (celular). */
export function OrderDrawer({ order, panel, onClose }: { order: Order | null; panel: Panel; onClose: () => void }) {
  return (
    <Sheet open={Boolean(order)} onClose={onClose} title={order ? "Pedido" : ""} closeLabel="Cerrar pedido" className="panel-drawer">
      {order && (
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <OrderDetail order={order} panel={panel} />
        </div>
      )}
    </Sheet>
  );
}
