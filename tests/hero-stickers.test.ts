import { describe, expect, it } from "vitest";
import { HERO_STICKER_IDS, isSeasonal, randomHeroSticker } from "@/components/store/hero-stickers";

describe("ilustraciones de la portada v1", () => {
  it("Papá Noel sale solo en diciembre (hora de Argentina)", () => {
    expect(isSeasonal("santa", new Date("2026-12-15T12:00:00Z"))).toBe(true);
    expect(isSeasonal("santa", new Date("2026-07-15T12:00:00Z"))).toBe(false);
    // 1 de enero 01:00 UTC = 31 de diciembre 22:00 en Argentina: todavía es diciembre
    expect(isSeasonal("santa", new Date("2027-01-01T01:00:00Z"))).toBe(true);
    expect(isSeasonal("dj", new Date("2026-07-15T12:00:00Z"))).toBe(true);
  });

  it("fuera de diciembre nunca sortea a Papá Noel ni repite la que se ve", () => {
    const julio = new Date("2026-07-15T12:00:00Z");
    for (let i = 0; i < 300; i++) {
      const pick = randomHeroSticker("girl", julio);
      expect(pick).not.toBe("santa");
      expect(pick).not.toBe("girl");
      expect(HERO_STICKER_IDS).toContain(pick);
    }
  });
});
