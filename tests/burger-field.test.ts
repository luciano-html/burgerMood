import { describe, expect, it } from "vitest";
import { layoutBurgers, nearestBurger, type FloatingBurger, type Rect } from "@/components/store/burger-field";

const touches = (b: FloatingBurger, o: Rect) =>
  b.x + b.size / 2 > o.x && b.x - b.size / 2 < o.x + o.w && b.y + b.size / 2 > o.y && b.y - b.size / 2 < o.y + o.h;

const title: Rect = { x: 80, y: 60, w: 400, h: 60 };
const promos: Rect = { x: 0, y: 200, w: 1366, h: 600 };
const cards: Rect[] = Array.from({ length: 12 }, (_, i) => ({
  x: 80 + (i % 4) * 304,
  y: 960 + Math.floor(i / 4) * 412,
  w: 292,
  h: 400,
}));
const input = { width: 1366, height: 2400, obstacles: [title, promos, ...cards] };

describe("burgers flotando en la carta", () => {
  it("con la misma semilla reparte igual, y son pocas y separadas", () => {
    const all = layoutBurgers(input);
    expect(layoutBurgers(input)).toEqual(all);
    expect(all.length).toBeGreaterThan(8);
    expect(all.length).toBeLessThan(45);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(210)));
  });

  it("ninguna toca una ficha, un título ni Promos", () => {
    for (const b of layoutBurgers(input)) expect([title, promos, ...cards].some((o) => touches(b, o))).toBe(false);
  });

  it("el puntero es la más cercana en pantalla y, si no hay, la más cercana de afuera", () => {
    const b = (x: number, y: number): FloatingBurger => ({ x, y, size: 40, rot: 0, duration: 8, delay: 0, dx: 0, dy: 0 });
    const list = [b(300, 100), b(110, 900), b(600, 100)];
    expect(nearestBurger(list, { x: 100, y: 110 }, { top: 0, bottom: 700 })).toBe(0);
    expect(nearestBurger(list, { x: 100, y: 500 }, { top: 300, bottom: 700 })).toBe(1);
    // La que se acaba de soltar no se vuelve a tomar
    expect(nearestBurger(list, { x: 100, y: 110 }, { top: 0, bottom: 700 }, (i) => i === 0)).toBe(2);
    expect(nearestBurger([], { x: 0, y: 0 }, { top: 0, bottom: 700 })).toBe(-1);
  });
});
