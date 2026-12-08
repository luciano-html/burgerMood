import type {
  CategoryConfig,
  CheeseType,
  DeliveryZone,
  Product,
  ProductIngredientModule,
} from "@/types/domain";

/** 8 zonas, una por precio (en OlaClick hay 17 polígonos con 8 precios). Se renombran con barrios desde Configuración. */
export const DEFAULT_DELIVERY_ZONES: DeliveryZone[] = [
  { id: "zona-1", name: "Zona 1", price: 2000 },
  { id: "zona-2", name: "Zona 2", price: 2500 },
  { id: "zona-3", name: "Zona 3", price: 3000 },
  { id: "zona-4", name: "Zona 4", price: 3500 },
  { id: "zona-5", name: "Zona 5", price: 4000 },
  { id: "zona-6", name: "Zona 6", price: 5000 },
  { id: "zona-7", name: "Zona 7", price: 6000 },
  { id: "zona-8", name: "Zona 8", price: 6500 },
];

function cheese(type: CheeseType, perPatty: number): ProductIngredientModule {
  const names: Record<CheeseType, string> = {
    cheddar: "Fetas de cheddar",
    dambo: "Fetas de queso dambo",
    azul: "Queso azul",
  };
  return {
    id: type === "cheddar" ? "cheddar" : `queso-${type}`,
    name: names[type],
    quantity: perPatty,
    scaleWithPatties: true,
    isCheddarSlices: type === "cheddar",
    cheese_type: type,
    removableByCustomer: true,
  };
}

function mod(id: string, name: string): ProductIngredientModule {
  return {
    id,
    name,
    quantity: 1,
    scaleWithPatties: false,
    isCheddarSlices: false,
    removableByCustomer: true,
  };
}

export const PRESET_INGREDIENT_MODULES: ProductIngredientModule[] = [
  { ...cheese("cheddar", 2) },
  { ...cheese("dambo", 2) },
  { ...cheese("azul", 1) },
  mod("bacon", "Bacon"),
  mod("panceta", "Panceta crispy"),
  mod("lechuga", "Lechuga"),
  mod("tomate", "Tomate"),
  mod("cebolla", "Cebolla fresca"),
  mod("cebolla-cruda", "Cebolla cruda"),
  mod("cebolla-caramelizada", "Cebolla caramelizada"),
  mod("cebolla-plancha", "Cebolla a la plancha"),
  mod("pepinillos", "Pepinillos"),
  mod("huevo", "Huevo"),
  mod("champinones", "Champiñones"),
  mod("rucula", "Rúcula"),
  mod("aderezo-gourmet", "Aderezo gourmet"),
  mod("barbacoa", "Salsa barbacoa"),
  mod("alioli", "Alioli"),
  mod("mostaza", "Mostaza"),
  mod("ketchup", "Ketchup"),
  mod("mayonesa", "Mayonesa"),
  mod("mayo-chipotle", "Mayonesa chipotle"),
  mod("richeleu", "Aderezo richeleu"),
];

/** Recetas de la carta de Burger Mood (ver docs/ADAPTACION_burgerMood.md §8). */
export const KNOWN_BURGER_MODULES: Record<string, ProductIngredientModule[]> = {
  cheese: [cheese("cheddar", 2)],
  "cheese-bacon": [cheese("cheddar", 2), mod("bacon", "Bacon")],
  persa: [
    cheese("cheddar", 2),
    mod("panceta", "Panceta"),
    mod("aderezo-gourmet", "Aderezo gourmet"),
    mod("barbacoa", "Salsa barbacoa"),
  ],
  macedonia: [
    cheese("cheddar", 2),
    mod("cebolla-caramelizada", "Cebolla caramelizada"),
    mod("panceta", "Panceta crispy"),
    mod("alioli", "Alioli"),
    mod("barbacoa", "Salsa barbacoa"),
  ],
  blt: [
    cheese("cheddar", 2),
    mod("bacon", "Bacon"),
    mod("lechuga", "Lechuga"),
    mod("tomate", "Tomate"),
    mod("aderezo-gourmet", "Aderezo gourmet"),
  ],
  sumeria: [
    cheese("azul", 1),
    mod("tomate", "Tomate"),
    mod("champinones", "Champiñones"),
    mod("rucula", "Rúcula"),
    mod("alioli", "Alioli"),
  ],
  esparta: [
    cheese("cheddar", 2),
    mod("cebolla-cruda", "Cebolla cruda"),
    mod("mostaza", "Mostaza"),
    mod("ketchup", "Ketchup"),
  ],
  griega: [
    cheese("dambo", 2),
    mod("lechuga", "Lechuga"),
    mod("tomate", "Tomate"),
    mod("huevo", "Huevo"),
    mod("pepinillos", "Pepinillos"),
    mod("cebolla", "Cebolla fresca"),
    mod("aderezo-gourmet", "Aderezo gourmet"),
  ],
  "paty-melt": [
    cheese("cheddar", 2),
    mod("cebolla-caramelizada", "Cebolla caramelizada"),
    mod("mayonesa", "Mayonesa"),
  ],
  denver: [cheese("cheddar", 2)],
  oklahoma: [cheese("cheddar", 2), mod("cebolla-plancha", "Cebolla a la plancha")],
  california: [cheese("cheddar", 2)],
  // Crispy: receta de la carta impresa.
  crispy: [
    cheese("cheddar", 2),
    mod("cebolla-crispy", "Cebolla crispy"),
    mod("panceta", "Panceta"),
    mod("salsa-crispy", "Salsa crispy"),
  ],
  // Glitch: receta pendiente (no está publicada). Sin módulos hasta confirmarla.
  glitch: [],
  tramposa: [
    cheese("cheddar", 2),
    mod("cebolla-caramelizada", "Cebolla caramelizada"),
    mod("mayo-chipotle", "Mayonesa chipotle"),
    mod("bacon", "Bacon bits"),
  ],
  egipcia: [
    cheese("cheddar", 2),
    mod("lechuga", "Lechuga"),
    mod("tomate", "Tomate"),
    mod("huevo", "Huevo"),
    mod("pepinillos", "Pepinillos"),
    mod("cebolla", "Cebolla fresca"),
    mod("aderezo-gourmet", "Aderezo gourmet"),
  ],
  inglesa: [
    cheese("dambo", 2),
    mod("lechuga", "Lechuga"),
    mod("tomate", "Tomate"),
    mod("huevo", "Huevo"),
    mod("pepinillos", "Pepinillos"),
    mod("cebolla", "Cebolla fresca"),
    mod("aderezo-gourmet", "Aderezo gourmet"),
  ],
  oslo: [
    cheese("cheddar", 2),
    mod("lechuga", "Lechuga"),
    mod("tomate", "Tomate"),
    mod("pepinillos", "Pepinillos"),
    mod("cebolla", "Cebolla fresca"),
    mod("richeleu", "Aderezo richeleu"),
  ],
  infantil: [cheese("cheddar", 2), mod("mayonesa", "Mayonesa")],
};

export function inferModulesFromDescription(
  description: string,
  isBurger = true
): ProductIngredientModule[] {
  if (!isBurger) return [];
  const lower = (description || "").toLowerCase();
  const result: ProductIngredientModule[] = [];

  if (/cheddar/.test(lower)) result.push(cheese("cheddar", 2));
  if (/dambo/.test(lower)) result.push(cheese("dambo", 2));
  if (/queso\s+azul/.test(lower)) result.push(cheese("azul", 1));

  if (/bacon|panceta/.test(lower)) result.push(mod("bacon", "Bacon"));
  if (/lechuga/.test(lower)) result.push(mod("lechuga", "Lechuga"));
  if (/tomate/.test(lower)) result.push(mod("tomate", "Tomate"));

  if (/cebolla\s+caramelizada/.test(lower)) {
    result.push(mod("cebolla-caramelizada", "Cebolla caramelizada"));
  } else if (/cebolla\s+crispy/.test(lower)) {
    result.push(mod("cebolla-crispy", "Cebolla crispy"));
  } else if (/cebolla\s+picada/.test(lower)) {
    result.push(mod("cebolla-picada", "Cebolla picada"));
  } else if (/cebolla/.test(lower)) {
    result.push(mod("cebolla", "Cebolla"));
  }

  if (/pepinillo/.test(lower)) result.push(mod("pepinillos", "Pepinillos"));
  if (/barbacoa/.test(lower)) result.push(mod("barbacoa", "Salsa barbacoa"));
  if (/alioli/.test(lower)) result.push(mod("alioli", "Alioli"));
  if (/ketchup/.test(lower)) result.push(mod("ketchup", "Ketchup"));
  if (/mostaza/.test(lower)) result.push(mod("mostaza", "Mostaza"));

  return result;
}

export function doesProductIncludeFries(
  product?: Pick<Product, "category" | "includes_fries" | "variants"> | null,
  categories?: CategoryConfig[]
): boolean {
  if (!product) return false;
  if (typeof product.includes_fries === "boolean") {
    return product.includes_fries;
  }
  if (product.category === "papas" || product.category === "combos") {
    return false;
  }
  if (categories?.length) {
    const found = categories.find((c) => c.id === product.category);
    if (found) return found.pricing_mode === "burgers";
  }
  return product.variants.some((v) => v.patties > 0);
}

export function getEffectiveProductModules(
  product?: Pick<
    Product,
    "id" | "category" | "description" | "ingredients" | "includes_fries" | "variants"
  > | null,
  categories?: CategoryConfig[]
): ProductIngredientModule[] {
  if (!product) return [];
  if (Array.isArray(product.ingredients)) {
    return product.ingredients.map((m) => ({ ...m }));
  }
  if (product.category === "papas" || product.category === "combos") {
    return [];
  }
  const known = KNOWN_BURGER_MODULES[product.id];
  if (known) {
    return known.map((m) => ({ ...m }));
  }
  const isBurger =
    product.variants.some((v) => v.patties > 0) ||
    doesProductIncludeFries(product, categories);
  return inferModulesFromDescription(product.description, isBurger);
}

export function getCustomerChipLabel(moduleItem: ProductIngredientModule): string {
  if (moduleItem.isCheddarSlices || /^fetas?\s+de\s+cheddar$/i.test(moduleItem.name)) {
    return "Cheddar";
  }
  if (moduleItem.cheese_type === "dambo") return "Queso dambo";
  return moduleItem.name;
}

export function formatRemovedIngredientsLabel(removedNames?: string[] | null): string {
  if (!Array.isArray(removedNames) || removedNames.length === 0) return "";
  return removedNames
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((name) => {
      const clean = /^fetas?\s+de\s+cheddar$/i.test(name) ? "cheddar" : name.toLowerCase();
      return clean.startsWith("sin ") ? `Sin ${clean.slice(4)}` : `Sin ${clean}`;
    })
    .join(", ");
}

export function mergeRemovedIntoComment(
  removedNames: string[] | null | undefined,
  manualComment: string
): string {
  const removedPart = formatRemovedIngredientsLabel(removedNames);
  const manual = manualComment.trim();
  if (!removedPart) return manual;
  if (!manual) return removedPart;
  if (manual.toLowerCase().includes(removedPart.toLowerCase())) return manual;
  return `${removedPart} · ${manual}`;
}

export function buildDescriptionFromModules(
  bread: string | null,
  modules: ProductIngredientModule[],
  includesFries: boolean
): string {
  const parts: string[] = [];
  if (bread?.trim()) {
    parts.push(bread.trim());
  }
  parts.push("medallón de carne");

  for (const m of modules) {
    if (m.isCheddarSlices || /^fetas?\s+de\s+cheddar$/i.test(m.name)) {
      parts.push(m.quantity >= 2 ? "doble cheddar fundido" : "cheddar fundido");
    } else if (m.name.trim()) {
      parts.push(m.name.trim().toLowerCase());
    }
  }

  let sentence = "";
  if (parts.length === 1) {
    sentence = parts[0];
  } else if (parts.length > 1) {
    sentence = `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}`;
  }
  if (sentence) {
    sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
  }
  if (includesFries) {
    sentence = `${sentence} Incluye porción de papas.`.trim();
  }
  return sentence;
}
