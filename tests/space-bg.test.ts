import { describe, expect, it } from "vitest";
import { INVADER_SIZE, SHIP_SIZE, createWorld, densities, stepWorld } from "@/lib/space-bg";

const seeded = (seed = 1) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe("densities", () => {
  it("keeps small screens light and caps large ones", () => {
    expect(densities(320, 480).stars).toBeLessThan(densities(1920, 1080).stars);
    expect(densities(8000, 8000)).toEqual({ stars: 140, invaders: 9 });
    expect(densities(100, 100).invaders).toBe(3);
  });
});

describe("stepWorld", () => {
  it("keeps every entity within bounds over a long run", () => {
    const rng = seeded(7);
    const world = createWorld(800, 600, rng);
    for (let i = 0; i < 5000; i++) stepWorld(world, 1 / 60, rng);
    for (const s of world.stars) expect(s.y).toBeLessThanOrEqual(600);
    for (const inv of world.invaders) {
      expect(inv.x).toBeGreaterThanOrEqual(-INVADER_SIZE.w);
      expect(inv.x).toBeLessThanOrEqual(800);
    }
    expect(world.ship.x).toBeGreaterThanOrEqual(0);
    expect(world.ship.x).toBeLessThanOrEqual(800 - SHIP_SIZE.w);
    expect(world.bullets.length).toBeLessThanOrEqual(14);
  });

  it("clamps a huge dt so a backgrounded tab can't teleport entities", () => {
    const rng = seeded(3);
    const world = createWorld(800, 600, rng);
    const before = world.stars.map((s) => s.y);
    stepWorld(world, 60, rng);
    world.stars.forEach((s, i) => {
      if (s.y < before[i]!) return; // wrapped past the bottom: legitimately jumped to the top
      expect(s.y - before[i]!).toBeLessThan(5);
    });
  });

  it("is a no-op at dt = 0", () => {
    const rng = seeded(5);
    const world = createWorld(800, 600, rng);
    const snapshot = JSON.stringify(world);
    stepWorld(world, 0, rng);
    expect(JSON.stringify(world)).toBe(snapshot);
  });
});
