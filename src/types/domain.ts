import type { WeeklySchedule } from "@/lib/store-schedule";
export type ProductCategory = string;

export type CategoryPricingMode = "burgers" | "single";

export interface CategoryConfig {
  id: string;
  name: string;
  pricing_mode: CategoryPricingMode;
  is_system: boolean;
  sort_order: number;
}

export interface DeliveryZone {
  id: string;
  name: string;
  price: number;
}

export interface ProductVariant {
  id: string;
  label: string;
  patties: number;
  price: number;
  compareAtPrice?: number | null;
}

export interface ComboComponentItem {
  productId: string;
  name: string;
  category: ProductCategory;
  bread: string | null;
  variantId: string;
  variantLabel: string;
  patties: number;
  quantity: number;
}

export interface ProductSupplyItem {
  name: string;
  quantity: number;
}

/** Tipos de medallón que el cierre de caja cuenta por separado (cada uno es un stock distinto). */
export type PattyType = "carne" | "smash" | "blend" | "pollo" | "lentejas";

/** Quesos que el cierre cuenta por separado. */
export type CheeseType = "cheddar" | "dambo" | "azul";

export interface ProductIngredientModule {
  id: string;
  name: string;
  quantity: number;
  scaleWithPatties?: boolean;
  /** Legado: equivale a `cheese_type: "cheddar"`. */
  isCheddarSlices?: boolean;
  /** Si el módulo es un queso que el cierre cuenta (fetas o porciones). */
  cheese_type?: CheeseType | null;
  removableByCustomer?: boolean;
}

/**
 * Agregado con precio que el cliente suma a un producto ("+ Bacon", "+ Medallón").
 * La lista es única (en `settings.addons`) y cada producto puede ocultar los que no le van.
 */
export interface AddonConfig {
  id: string;
  name: string;
  price: number;
  /** Medallones extra por unidad. Heredan el `patty_type` del producto al que se agregan. */
  patties?: number;
  /** Queso extra por unidad (fetas o porciones), para el conteo del cierre. */
  cheese_type?: CheeseType | null;
  cheese_quantity?: number;
  is_available: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  bread: string | null;
  description: string;
  image_url: string;
  variants: ProductVariant[];
  includes_fries?: boolean | null;
  ingredients?: ProductIngredientModule[] | null;
  combo_items?: ComboComponentItem[] | null;
  trays_per_unit?: number | null;
  extra_supplies?: ProductSupplyItem[] | null;
  /** Tipo de medallón (default `carne`). Lo usa el cierre para contar cada stock. */
  patty_type?: PattyType | null;
  /** Ids de `settings.addons` que este producto NO ofrece. */
  hidden_addons?: string[] | null;
  is_available: boolean;
  sort_order: number;
}

export interface StoreSettings {
  id: number;
  /** Switch manual. Con `auto_schedule`, vale solo mientras dure el pisado (`manual_override_until`). */
  is_open: boolean;
  /** Si está activo, el local abre y cierra solo según `weekly_schedule`. */
  auto_schedule: boolean;
  weekly_schedule: WeeklySchedule;
  /** Hasta cuándo el switch manual pisa al horario automático (ISO). */
  manual_override_until: string | null;
  delivery_fee: number;
  delivery_zones: DeliveryZone[];
  whatsapp_number: string;
  transfer_alias: string;
  pickup_address: string;
  burgers_section_title: string;
  categories: CategoryConfig[];
  /** Agregados con precio (lista única para los productos con tamaños). */
  addons: AddonConfig[];
  schedule_label: string;
  closed_message: string;
  admin_pin?: string;
  updated_at: string;
}

export type FulfillmentType = "delivery" | "pickup";
/** `card` (Tarjeta / QR) solo se acepta en mostrador y mesas: en un delivery no hay posnet. */
export type PaymentMethod = "transfer" | "cash" | "card";
export type OrderStatus =
  | "pending_wsp"
  | "preparing"
  | "ready_pickup"
  | "delivering"
  | "completed"
  | "cancelled";

/** Foto de un agregado dentro de una línea del pedido (precio congelado al pedir). */
export interface OrderItemAddon {
  id: string;
  name: string;
  /** Precio por unidad del agregado. */
  unitPrice: number;
  /** Cantidad del agregado por cada unidad del producto. */
  quantity: number;
  patties?: number;
  cheese_type?: CheeseType | null;
  cheese_quantity?: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  category: ProductCategory;
  bread: string | null;
  variantId: string;
  variantLabel: string;
  patties: number;
  /** Precio por unidad YA con los agregados: `basePrice + Σ(addon.unitPrice × addon.quantity)`. */
  unitPrice: number;
  /** Precio de la variante sin agregados (congelado al pedir). */
  basePrice?: number;
  quantity: number;
  comment: string;
  removed_ingredients?: string[] | null;
  addons?: OrderItemAddon[] | null;
  patty_type?: PattyType | null;
  combo_items?: ComboComponentItem[] | null;
}

export interface Order {
  id: string;
  code: string;
  source?: "web" | "pos";
  customer_name: string;
  customer_phone: string;
  fulfillment_type: FulfillmentType;
  delivery_zone_id?: string | null;
  delivery_zone_name?: string | null;
  address: string | null;
  address_notes: string | null;
  payment_method: PaymentMethod;
  cash_tendered: number | null;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: OrderStatus;
  whatsapp_message: string;
  wsp_confirmed?: boolean;
  /** El empleado ya mandó por WhatsApp el pedido de confirmación al cliente. */
  wsp_requested?: boolean;
  closure_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CashClosureItemSummary {
  name: string;
  variantLabel: string;
  quantity: number;
  revenue: number;
}

export interface CashClosureOrderDetail {
  code: string;
  customer_name: string;
  customer_phone?: string;
  payment_method: PaymentMethod;
  fulfillment_type: FulfillmentType;
  delivery_zone_id?: string | null;
  delivery_zone_name?: string | null;
  address?: string | null;
  address_notes?: string | null;
  subtotal?: number;
  delivery_fee?: number;
  cash_tendered?: number | null;
  total: number;
  created_at: string;
  items: OrderItem[];
}

export interface CashClosureSupplyEntry {
  name: string;
  quantity: number;
}

export interface CashClosureSuppliesSummary {
  total_patties: number;
  /** Medallones por tipo (carne, smash, blend, pollo, lentejas). */
  patties_by_type?: CashClosureSupplyEntry[];
  breads: CashClosureSupplyEntry[];
  total_cheddar_slices?: number;
  /** Quesos por tipo (cheddar, dambo, azul). */
  cheeses_by_type?: CashClosureSupplyEntry[];
  total_trays: number;
  extras: CashClosureSupplyEntry[];
}

export interface CashClosure {
  id: string;
  closed_at: string;
  date_key: string;
  orders_count: number;
  total_amount: number;
  cash_amount: number;
  transfer_amount: number;
  /** Tarjeta / QR (mostrador y mesas). `cash + transfer + card = total`. */
  card_amount?: number;
  delivery_fees_total: number;
  items_summary: CashClosureItemSummary[];
  orders_detail: CashClosureOrderDetail[];
  supplies_summary?: CashClosureSuppliesSummary | null;
}

export interface AppStateSnapshot {
  mode: "supabase" | "local";
  /** `public`: sin pedidos ni cierres (visitantes). `admin`: snapshot completo (PIN válido). */
  scope?: "public" | "admin";
  settings: StoreSettings;
  products: Product[];
  orders: Order[];
  cash_closures: CashClosure[];
  updatedAt: string;
}

/** Reportes de problemas (panel, pantalla de PIN, tienda o errores automáticos del servidor). */
export type ErrorReportOrigin = "panel" | "pin" | "tienda" | "sistema";
export type ErrorReportKind = "bug" | "order" | "suggestion" | "system";
export type ErrorReportUrgency = "low" | "high";
export type ErrorReportStatus = "open" | "resolved";

export interface ErrorReportContext {
  /** Sección del panel o pantalla donde pasó. */
  section?: string;
  /** Ruta sin datos sensibles (el link de seguimiento se recorta). */
  path?: string;
  user_agent?: string;
  viewport?: string;
  /** Commit desplegado (Vercel). */
  app_version?: string;
  /** Últimos errores técnicos que registró esa pantalla. */
  recent_errors?: string[];
  /** Solo errores automáticos: ruta de la API. */
  route?: string;
}

export interface ErrorReport {
  id: string;
  number: number;
  code: string;
  created_at: string;
  origin: ErrorReportOrigin;
  kind: ErrorReportKind;
  urgency: ErrorReportUrgency;
  description: string;
  order_code: string | null;
  context: ErrorReportContext;
  has_screenshot: boolean;
  /** Solo en el detalle (`GET /api/error-reports/[code]`): data URL de la captura. */
  screenshot?: string | null;
  fingerprint?: string | null;
  status: ErrorReportStatus;
  note: string | null;
  resolved_at: string | null;
}
