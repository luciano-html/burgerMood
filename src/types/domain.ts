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
  /** PIN del mozo (hash scrypt). Entra solo a Mesas y ve Pedidos. `null` = sin acceso de mozo. Nunca sale al público. */
  waiter_pin?: string | null;
  /** Mesas del local. El orden del array es el orden en el panel. */
  tables: TableConfig[];
  updated_at: string;
}

/** Mesa del salón. Si está libre u ocupada NO se guarda acá: sale de la sesión activa. */
export interface TableConfig {
  id: string;
  name: string;
  /** Número o código corto para la cuenta: `M4-012`. */
  code: string;
  /** Sector: "Salón", "Vereda"... */
  area: string;
  capacity: number;
  is_active: boolean;
}

export type TableSessionStatus = "open" | "bill_requested" | "closed" | "cancelled";

export interface TablePayment {
  method: PaymentMethod;
  amount: number;
}

export interface StatusHistoryEntry {
  status: string;
  at: string;
}

/** Cuenta de una mesa: se abre al sentarse, junta rondas y se cierra al cobrar. */
export interface TableSession {
  id: string;
  /** `M4-012`: código de la mesa + correlativo global. */
  code: string;
  table_id: string;
  /** Foto del nombre de la mesa (si después se renombra, el histórico no cambia). */
  table_name: string;
  status: TableSessionStatus;
  guests: number;
  /** Secreto para el futuro QR de autopedido. Cambia en cada sesión. */
  token: string;
  /** Pagos al cerrar: la suma tiene que ser exactamente `total`. */
  payments: TablePayment[];
  /** Fotos al cerrar (mientras está abierta se calculan de las rondas). */
  subtotal: number;
  total: number;
  status_history: StatusHistoryEntry[];
  opened_at: string;
  closed_at: string | null;
  closure_id: string | null;
  /** Quién abrió la cuenta (copia del nombre: si después se renombra el mozo, el historial no cambia). */
  opened_by_id?: string | null;
  opened_by_name?: string | null;
  /** Quién cobró la mesa. */
  closed_by_id?: string | null;
  closed_by_name?: string | null;
  created_at: string;
  updated_at: string;
}

export type StaffRole = "owner" | "waiter";

/** Mozo con su propio PIN. El hash nunca sale del servidor. No se borran: se desactivan. */
export interface Waiter {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

/** Quién hizo una acción del salón. `id: null` es el dueño. */
export interface StaffActor {
  id: string | null;
  name: string;
}

/** `dine_in`: ronda de una mesa (no lleva envío ni dirección). */
export type FulfillmentType = "delivery" | "pickup" | "dine_in";
/** `card` (Tarjeta / QR) solo se acepta en mostrador y mesas: en un delivery no hay posnet. */
export type PaymentMethod = "transfer" | "cash" | "card";
export type OrderStatus =
  | "pending_wsp"
  | "preparing"
  | "ready_pickup"
  | "delivering"
  | "completed"
  | "cancelled"
  /** Solo rondas de mesa: salió de cocina y está en la mesa. */
  | "served";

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
  /** `table`: ronda de una mesa (cargada por el mozo; a futuro también por QR). */
  source?: "web" | "pos" | "table";
  /** Cuenta de mesa a la que pertenece la ronda. */
  table_session_id?: string | null;
  /** Quién cargó la ronda. En el MVP siempre `mozo`. */
  table_source?: "mozo" | "qr" | null;
  round_number?: number | null;
  /** Rondas de mesa: quién la cargó (copia del nombre). */
  waiter_id?: string | null;
  waiter_name?: string | null;
  /** `[{ status, at }]` de cada transición. */
  status_history?: StatusHistoryEntry[] | null;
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
  /** Solo cuentas de mesa: la cuenta entera es UN detalle (todas sus rondas) con sus pagos. */
  table_session_code?: string | null;
  payments?: TablePayment[] | null;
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
  /** Cuentas de mesa incluidas en el cierre. */
  table_sessions_count?: number;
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
  /** Cuentas de mesa abiertas y las cerradas que todavía no entraron en un cierre de caja. */
  table_sessions?: TableSession[];
  /** Rol de la sesión del panel que pidió el snapshot. */
  role?: StaffRole;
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
