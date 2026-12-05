import { addonsPattiesPerUnit } from "@/lib/addons";
import { getEffectiveProductModules, KNOWN_BURGER_MODULES } from "@/lib/burger-modules";
import type {
  CashClosureItemSummary,
  CashClosureSuppliesSummary,
  CheeseType,
  Order,
  OrderItem,
  PattyType,
  Product,
  ProductIngredientModule,
} from "@/types/domain";

export function getOrderTotalPatties(order: Pick<Order, "items">): number {
  return order.items.reduce((sum, item) => {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    if (item.combo_items?.length) {
      const comboPatties = item.combo_items.reduce(
        (acc, sub) =>
          acc +
          Math.max(0, Number(sub.patties) || 0) *
            Math.max(1, Math.floor(Number(sub.quantity) || 1)),
        0
      );
      return sum + comboPatties * qty;
    }
    const perUnit = Math.max(0, Number(item.patties) || 0) + addonsPattiesPerUnit(item.addons);
    return sum + perUnit * qty;
  }, 0);
}

export const STANDARD_BREAD_OPTIONS = [
  "Pan de Papa",
  "Pan de Papa Martin's",
  "Pan de Queso sin TACC",
  "Pan de Molde",
] as const;

export const PATTY_TYPES: PattyType[] = ["carne", "smash", "blend", "pollo", "lentejas"];

export const PATTY_TYPE_LABELS: Record<PattyType, string> = {
  carne: "Carne",
  smash: "Smash",
  blend: "Blend",
  pollo: "Pollo",
  lentejas: "Lentejas",
};

export const CHEESE_TYPES: CheeseType[] = ["cheddar", "dambo", "azul"];

export const CHEESE_TYPE_LABELS: Record<CheeseType, string> = {
  cheddar: "Cheddar",
  dambo: "Dambo",
  azul: "Queso azul",
};

export function normalizePattyType(raw?: unknown): PattyType {
  return PATTY_TYPES.includes(raw as PattyType) ? (raw as PattyType) : "carne";
}

/** Queso que cuenta un módulo de receta (o `null` si no es un queso contado). */
export function getModuleCheeseType(m: ProductIngredientModule): CheeseType | null {
  if (m.cheese_type && CHEESE_TYPES.includes(m.cheese_type)) return m.cheese_type;
  if (m.isCheddarSlices || /cheddar/i.test(m.name)) return "cheddar";
  if (/dambo/i.test(m.name)) return "dambo";
  if (/queso\s+azul|roquefort/i.test(m.name)) return "azul";
  return null;
}

export function normalizeBreadName(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === "sin pan" || lower === "ninguno") return null;
  if (/sin\s*tacc|libre\s+de\s+gluten|pan\s+de\s+queso/.test(lower)) return "Pan de Queso sin TACC";
  if (/martin/.test(lower)) return "Pan de Papa Martin's";
  if (/papa/.test(lower)) return "Pan de Papa";
  if (/molde|lactal/.test(lower)) return "Pan de Molde";
  return trimmed;
}

export function getEffectiveTraysPerUnit(
  product?: Product | null,
  fallbackCategory?: string
): number {
  if (
    product &&
    typeof product.trays_per_unit === "number" &&
    Number.isFinite(product.trays_per_unit)
  ) {
    return Math.max(0, Math.floor(product.trays_per_unit));
  }
  const cat = product?.category ?? fallbackCategory ?? "";
  return cat === "papas" ? 1 : 0;
}

function addMapCount(map: Map<string, number>, key: string, delta: number) {
  if (delta <= 0 || !key.trim()) return;
  map.set(key, (map.get(key) ?? 0) + delta);
}

/** El cliente quitó ese queso de la línea (chip o "sin X" en el comentario). */
function isCheeseRemoved(
  item: Pick<OrderItem, "removed_ingredients" | "comment">,
  module: ProductIngredientModule,
  cheese: CheeseType
): boolean {
  const removed = Array.isArray(item.removed_ingredients) ? item.removed_ingredients : [];
  const moduleName = module.name.trim().toLowerCase();
  const cheeseRe = cheese === "azul" ? /queso\s+azul|azul/i : new RegExp(cheese, "i");
  if (
    removed.some((r) => {
      const lower = r.trim().toLowerCase();
      return lower === moduleName || cheeseRe.test(lower) || /^queso$/.test(lower);
    })
  ) {
    return true;
  }
  const comment = item.comment || "";
  if (/\bsin\s+queso\b(?!\s+azul)/i.test(comment)) return true;
  if (cheese === "azul") return /\bsin\s+(queso\s+)?azul\b/i.test(comment);
  return new RegExp(`\\bsin\\s+${cheese}\\b`, "i").test(comment);
}

function countCheesesForModules(
  modules: ProductIngredientModule[],
  pattiesPerUnit: number,
  unitsCount: number,
  item: Pick<OrderItem, "removed_ingredients" | "comment">,
  cheeseMap: Map<string, number>
): void {
  for (const m of modules) {
    const cheese = getModuleCheeseType(m);
    if (!cheese || isCheeseRemoved(item, m, cheese)) continue;
    const perUnit = m.scaleWithPatties
      ? Math.max(0, m.quantity) * Math.max(0, pattiesPerUnit)
      : Math.max(0, m.quantity);
    addMapCount(cheeseMap, cheese, perUnit * unitsCount);
  }
}

function fallbackModules(productId: string, pattiesPerUnit: number): ProductIngredientModule[] {
  return (
    KNOWN_BURGER_MODULES[productId] ??
    (pattiesPerUnit > 0
      ? [
          {
            id: "cheddar",
            name: "Fetas de cheddar",
            quantity: 1,
            scaleWithPatties: true,
            cheese_type: "cheddar",
          },
        ]
      : [])
  );
}

function entriesFromMap(map: Map<string, number>, labels?: Record<string, string>) {
  return Array.from(map.entries())
    .map(([key, quantity]) => ({ name: labels?.[key] ?? key, quantity }))
    .sort((a, b) => b.quantity - a.quantity);
}

export function buildItemsSummaryFromOrders(
  orders: Array<{ items: OrderItem[] }>
): CashClosureItemSummary[] {
  const itemMap = new Map<string, CashClosureItemSummary>();
  for (const order of orders) {
    for (const item of order.items) {
      const key = `${item.name}__${item.variantLabel}`;
      const existing = itemMap.get(key);
      const revenue = item.unitPrice * item.quantity;
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += revenue;
      } else {
        itemMap.set(key, {
          name: item.name,
          variantLabel: item.variantLabel,
          quantity: item.quantity,
          revenue,
        });
      }
    }
  }
  return Array.from(itemMap.values()).sort((a, b) => b.quantity - a.quantity);
}

export function calculateSuppliesSummary(
  orders: Array<{ items: OrderItem[] }>,
  products: Product[]
): CashClosureSuppliesSummary {
  const productsMap = new Map(products.map((p) => [p.id, p]));
  let totalTrays = 0;
  const pattiesMap = new Map<string, number>();
  const cheeseMap = new Map<string, number>();
  const breadsMap = new Map<string, number>();
  const extrasMap = new Map<string, number>();

  const countExtras = (prod: Product | null, units: number) => {
    if (!prod?.extra_supplies?.length) return;
    for (const extra of prod.extra_supplies) {
      addMapCount(extrasMap, extra.name.trim(), extra.quantity * units);
    }
  };

  for (const order of orders) {
    for (const item of order.items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const liveProd = productsMap.get(item.productId) ?? null;

      const comboComponents = liveProd?.combo_items?.length
        ? liveProd.combo_items
        : item.combo_items?.length
          ? item.combo_items
          : null;

      if (comboComponents) {
        totalTrays += getEffectiveTraysPerUnit(liveProd, item.category) * qty;
        countExtras(liveProd, qty);

        for (const sub of comboComponents) {
          const subTotalQty = Math.max(1, Math.floor(sub.quantity || 1)) * qty;
          const subProd = productsMap.get(sub.productId) ?? null;
          const subVariant = subProd?.variants.find((v) => v.id === sub.variantId);

          const pattiesPerUnit = Math.max(0, subVariant ? subVariant.patties : sub.patties);
          addMapCount(pattiesMap, normalizePattyType(subProd?.patty_type), pattiesPerUnit * subTotalQty);

          const breadName = normalizeBreadName(subProd !== null ? subProd.bread : sub.bread);
          if (breadName) addMapCount(breadsMap, breadName, subTotalQty);

          const subModules = subProd
            ? getEffectiveProductModules(subProd)
            : fallbackModules(sub.productId, pattiesPerUnit);
          // Las quitas de un combo se escriben en la línea del combo.
          countCheesesForModules(subModules, pattiesPerUnit, subTotalQty, item, cheeseMap);

          totalTrays += getEffectiveTraysPerUnit(subProd, sub.category) * subTotalQty;
          countExtras(subProd, subTotalQty);
        }
        continue;
      }

      const liveVariant = liveProd?.variants.find((v) => v.id === item.variantId);
      const pattiesPerUnit = Math.max(0, liveVariant ? liveVariant.patties : item.patties);
      const pattyType = normalizePattyType(liveProd?.patty_type ?? item.patty_type);
      // Los medallones extra heredan el tipo de la burger a la que se agregan.
      const extraPatties = addonsPattiesPerUnit(item.addons);
      addMapCount(pattiesMap, pattyType, (pattiesPerUnit + extraPatties) * qty);

      const breadName = normalizeBreadName(liveProd !== null ? liveProd.bread : item.bread);
      if (breadName) addMapCount(breadsMap, breadName, qty);

      const modules = liveProd
        ? getEffectiveProductModules(liveProd)
        : fallbackModules(item.productId, pattiesPerUnit);
      countCheesesForModules(modules, pattiesPerUnit, qty, item, cheeseMap);

      // Quesos que suman los agregados ("+ Cheddar", "+ Medallón con cheddar").
      for (const addon of item.addons ?? []) {
        if (!addon.cheese_type || !CHEESE_TYPES.includes(addon.cheese_type)) continue;
        const perUnit =
          Math.max(0, Math.floor(Number(addon.cheese_quantity) || 0)) *
          Math.max(1, Math.floor(Number(addon.quantity) || 1));
        addMapCount(cheeseMap, addon.cheese_type, perUnit * qty);
      }

      totalTrays += getEffectiveTraysPerUnit(liveProd, item.category) * qty;
      countExtras(liveProd, qty);
    }
  }

  const totalPatties = Array.from(pattiesMap.values()).reduce((a, b) => a + b, 0);
  return {
    total_patties: totalPatties,
    patties_by_type: entriesFromMap(pattiesMap, PATTY_TYPE_LABELS),
    breads: entriesFromMap(breadsMap),
    total_cheddar_slices: cheeseMap.get("cheddar") ?? 0,
    cheeses_by_type: entriesFromMap(cheeseMap, CHEESE_TYPE_LABELS),
    total_trays: totalTrays,
    extras: entriesFromMap(extrasMap),
  };
}

export function mergeSuppliesSummaries(
  summaries: CashClosureSuppliesSummary[]
): CashClosureSuppliesSummary {
  let totalPatties = 0;
  let totalCheddarSlices = 0;
  let totalTrays = 0;
  const pattiesMap = new Map<string, number>();
  const cheeseMap = new Map<string, number>();
  const breadsMap = new Map<string, number>();
  const extrasMap = new Map<string, number>();

  for (const s of summaries) {
    totalPatties += s.total_patties || 0;
    totalCheddarSlices += s.total_cheddar_slices || 0;
    totalTrays += s.total_trays || 0;
    for (const p of s.patties_by_type || []) addMapCount(pattiesMap, p.name, p.quantity);
    for (const c of s.cheeses_by_type || []) addMapCount(cheeseMap, c.name, c.quantity);
    for (const b of s.breads || []) addMapCount(breadsMap, b.name, b.quantity);
    for (const e of s.extras || []) addMapCount(extrasMap, e.name, e.quantity);
  }

  return {
    total_patties: totalPatties,
    patties_by_type: entriesFromMap(pattiesMap),
    breads: entriesFromMap(breadsMap),
    total_cheddar_slices: totalCheddarSlices,
    cheeses_by_type: entriesFromMap(cheeseMap),
    total_trays: totalTrays,
    extras: entriesFromMap(extrasMap),
  };
}
