import type {
  AddonConfig,
  CategoryConfig,
  CheeseType,
  OrderItemAddon,
  Product,
} from "@/types/domain";

/** Máximo de veces que se puede sumar un mismo agregado por unidad del producto. */
export const MAX_ADDON_QUANTITY = 5;
/** Máximo de agregados distintos por línea. */
export const MAX_ADDONS_PER_ITEM = 10;

const CHEESE_TYPES: CheeseType[] = ["cheddar", "dambo", "azul"];

export const DEFAULT_ADDONS: AddonConfig[] = [
  {
    id: "medallon-extra",
    name: "Medallón extra con cheddar",
    price: 4500,
    patties: 1,
    cheese_type: "cheddar",
    cheese_quantity: 2,
    is_available: true,
  },
  {
    id: "cheddar-extra",
    name: "Extra cheddar en fetas",
    price: 3000,
    cheese_type: "cheddar",
    cheese_quantity: 2,
    is_available: true,
  },
  { id: "cebolla-caramelizada", name: "Cebolla caramelizada", price: 2000, is_available: true },
  { id: "bacon", name: "Bacon en tiras", price: 2000, is_available: true },
  { id: "huevo", name: "Huevo", price: 2000, is_available: true },
  { id: "papas-extra", name: "Porción extra de papas", price: 5000, is_available: true },
];

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, max);
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** Sanea la lista de agregados de la configuración (ids únicos, precios enteros ≥ 0). */
export function normalizeAddons(raw?: AddonConfig[] | null): AddonConfig[] {
  if (!Array.isArray(raw)) return DEFAULT_ADDONS.map((a) => ({ ...a }));
  const seen = new Set<string>();
  const result: AddonConfig[] = [];
  for (const item of raw.slice(0, 40)) {
    if (!item || typeof item !== "object") continue;
    const name = cleanText(item.name, 60);
    if (!name) continue;
    const baseId = cleanText(item.id, 40) || slug(name) || "agregado";
    const id = seen.has(baseId) ? `${baseId}-${result.length + 1}` : baseId;
    seen.add(id);
    const cheese = CHEESE_TYPES.includes(item.cheese_type as CheeseType)
      ? (item.cheese_type as CheeseType)
      : null;
    result.push({
      id,
      name,
      price: Math.max(0, Math.min(500_000, Math.round(Number(item.price) || 0))),
      patties: Math.max(0, Math.min(5, Math.floor(Number(item.patties) || 0))),
      cheese_type: cheese,
      cheese_quantity: cheese ? Math.max(0, Math.min(10, Math.floor(Number(item.cheese_quantity) || 0))) : 0,
      is_available: item.is_available !== false,
    });
  }
  return result;
}

/** Solo los productos con tamaños (categoría `burgers`) aceptan agregados; nunca combos ni precio único. */
export function productAcceptsAddons(
  product: Pick<Product, "category" | "variants" | "combo_items">,
  categories?: CategoryConfig[]
): boolean {
  if (product.category === "combos" || product.combo_items?.length) return false;
  const category = categories?.find((c) => c.id === product.category);
  if (category) return category.pricing_mode === "burgers";
  return product.variants.some((v) => v.patties > 0);
}

/** Agregados que ofrece un producto: los disponibles de la lista menos los que el producto oculta. */
export function getAvailableAddonsForProduct(
  product: Pick<Product, "category" | "variants" | "combo_items" | "hidden_addons">,
  addons: AddonConfig[],
  categories?: CategoryConfig[]
): AddonConfig[] {
  if (!productAcceptsAddons(product, categories)) return [];
  const hidden = new Set(product.hidden_addons ?? []);
  return addons.filter((a) => a.is_available && !hidden.has(a.id));
}

export interface AddonRequest {
  id: string;
  quantity?: number;
}

/**
 * Resuelve los agregados pedidos contra la carta viva. El precio SIEMPRE sale de la configuración
 * del servidor: lo que mande el navegador se ignora. Un agregado oculto, agotado o inexistente
 * se rechaza con un error (no se descarta en silencio: el cliente pagaría otra cosa de lo que pidió).
 *
 * `previous` permite conservar el precio de un agregado que ya estaba en la línea al editar.
 */
export function resolveOrderItemAddons(
  product: Pick<Product, "name" | "category" | "variants" | "combo_items" | "hidden_addons">,
  requested: AddonRequest[] | null | undefined,
  addons: AddonConfig[],
  categories?: CategoryConfig[],
  previous?: OrderItemAddon[] | null
): OrderItemAddon[] | null {
  if (!Array.isArray(requested) || requested.length === 0) return null;
  const available = new Map(
    getAvailableAddonsForProduct(product, addons, categories).map((a) => [a.id, a])
  );
  const previousMap = new Map((previous ?? []).map((a) => [a.id, a]));
  const merged = new Map<string, OrderItemAddon>();

  for (const req of requested.slice(0, MAX_ADDONS_PER_ITEM * 2)) {
    const id = cleanText(req?.id, 40);
    if (!id) continue;
    const prev = previousMap.get(id);
    const config = available.get(id);
    if (!config && !prev) {
      throw new Error(`El agregado "${id}" no está disponible para "${product.name}".`);
    }
    const qty = Math.max(1, Math.min(MAX_ADDON_QUANTITY, Math.floor(Number(req.quantity) || 1)));
    const existing = merged.get(id);
    if (existing) {
      existing.quantity = Math.min(MAX_ADDON_QUANTITY, existing.quantity + qty);
      continue;
    }
    // Al editar, un agregado que ya estaba conserva su precio (no se cobra un aumento posterior).
    const source = prev ?? config!;
    merged.set(id, {
      id,
      name: cleanText(source.name, 60) || id,
      unitPrice: Math.max(0, Math.round(Number(prev ? prev.unitPrice : config!.price) || 0)),
      quantity: qty,
      patties: Math.max(0, Math.floor(Number(source.patties) || 0)),
      cheese_type: source.cheese_type ?? null,
      cheese_quantity: Math.max(0, Math.floor(Number(source.cheese_quantity) || 0)),
    });
  }

  const list = Array.from(merged.values()).slice(0, MAX_ADDONS_PER_ITEM);
  return list.length > 0 ? list : null;
}

/** Suma de los agregados por UNA unidad del producto. */
export function addonsUnitTotal(addons?: OrderItemAddon[] | null): number {
  if (!Array.isArray(addons)) return 0;
  return addons.reduce(
    (sum, a) => sum + Math.max(0, Math.round(Number(a.unitPrice) || 0)) * Math.max(1, Math.floor(Number(a.quantity) || 1)),
    0
  );
}

/** `+ Bacon en tiras, + 2x Huevo` (para comanda, WhatsApp y comentario). */
export function formatAddonsLabel(addons?: OrderItemAddon[] | null): string {
  if (!Array.isArray(addons) || addons.length === 0) return "";
  return addons
    .map((a) => (a.quantity > 1 ? `+ ${a.quantity}x ${a.name}` : `+ ${a.name}`))
    .join(", ");
}

/**
 * Antepone los agregados al comentario del ítem (igual que las quitas): así llegan a cocina, a la
 * comanda impresa y al WhatsApp aunque otro lector solo mire el comentario.
 */
export function mergeAddonsIntoComment(addons: OrderItemAddon[] | null | undefined, comment: string): string {
  const label = formatAddonsLabel(addons);
  const clean = comment.trim();
  if (!label) return clean;
  if (!clean) return label;
  if (clean.includes(label)) return clean;
  return `${label} · ${clean}`;
}

/** Medallones extra por unidad que suman los agregados. */
export function addonsPattiesPerUnit(addons?: OrderItemAddon[] | null): number {
  if (!Array.isArray(addons)) return 0;
  return addons.reduce(
    (sum, a) => sum + Math.max(0, Math.floor(Number(a.patties) || 0)) * Math.max(1, Math.floor(Number(a.quantity) || 1)),
    0
  );
}

/** Quita del comentario la etiqueta de agregados que se antepuso antes (para re-armarla al editar). */
export function stripAddonsFromComment(comment: string, addons?: OrderItemAddon[] | null): string {
  const label = formatAddonsLabel(addons);
  const clean = comment.trim();
  if (!label || !clean.startsWith(label)) return clean;
  return clean.slice(label.length).replace(/^\s*·\s*/, "").trim();
}
