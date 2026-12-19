/** Pixel-art "space invaders" backdrop: sprite data and a pure world simulation. */

export const INVADER_SPRITE: readonly string[] = [
  "..#.....#..",
  "...#...#...",
  "..#######..",
  ".##.###.##.",
  "###########",
  "#.#######.#",
  "#.#.....#.#",
  "...##.##...",
];

export const SHIP_SPRITE: readonly string[] = [
  "....#....",
  "...###...",
  "..#####..",
  ".#######.",
  "#########",
];

/** CSS pixels per sprite pixel. */
export const INVADER_SCALE = 3;
export const SHIP_SCALE = 3;

export interface Star {
  x: number;
  y: number;
  size: number;
  speed: number; // px/s
  alpha: number;
}
export interface Invader {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface Bullet {
  x: number;
  y: number;
  vy: number; // negative = up
  friendly: boolean; // fired by the ship
}
export interface Ship {
  x: number;
  vx: number;
}
export interface World {
  w: number;
  h: number;
  stars: Star[];
  invaders: Invader[];
  bullets: Bullet[];
  ship: Ship;
}

export type Rng = () => number;

const spriteSize = (s: readonly string[], scale: number) => ({
  w: s[0]!.length * scale,
  h: s.length * scale,
});
export const INVADER_SIZE = spriteSize(INVADER_SPRITE, INVADER_SCALE);
export const SHIP_SIZE = spriteSize(SHIP_SPRITE, SHIP_SCALE);

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const range = (rng: Rng, lo: number, hi: number) => lo + rng() * (hi - lo);

/** Entity counts scale with viewport area so phones stay calm and cheap. */
export function densities(w: number, h: number) {
  const area = w * h;
  return {
    stars: Math.round(clamp(area / 9000, 24, 140)),
    invaders: Math.round(clamp(area / 130000, 3, 9)),
  };
}

export function createWorld(w: number, h: number, rng: Rng): World {
  const d = densities(w, h);
  return {
    w,
    h,
    stars: Array.from({ length: d.stars }, () => ({
      x: Math.floor(rng() * w),
      y: Math.floor(rng() * h),
      size: rng() < 0.2 ? 2 : 1,
      speed: range(rng, 6, 26),
      alpha: range(rng, 0.25, 0.9),
    })),
    invaders: Array.from({ length: d.invaders }, () => ({
      x: rng() * w,
      y: rng() * h,
      vx: range(rng, -14, 14),
      vy: range(rng, 4, 12),
    })),
    bullets: [],
    ship: { x: rng() * w, vx: rng() < 0.5 ? -40 : 40 },
  };
}

const MAX_BULLETS = 14;
const INVADER_FIRE_PER_SEC = 0.12;
const SHIP_FIRE_PER_SEC = 0.35;

/** Advance the world by dt seconds, mutating it. dt is clamped so a throttled tab can't teleport things. */
export function stepWorld(world: World, dtRaw: number, rng: Rng): void {
  const dt = clamp(dtRaw, 0, 0.1);
  const { w, h } = world;

  for (const s of world.stars) {
    s.y += s.speed * dt;
    if (s.y > h) {
      s.y = -s.size;
      s.x = Math.floor(rng() * w);
    }
  }

  for (const inv of world.invaders) {
    inv.x += inv.vx * dt;
    inv.y += inv.vy * dt;
    if (inv.x < -INVADER_SIZE.w) inv.x = w;
    else if (inv.x > w) inv.x = -INVADER_SIZE.w;
    if (inv.y > h) {
      inv.y = -INVADER_SIZE.h;
      inv.x = rng() * w;
    }
    if (world.bullets.length < MAX_BULLETS && rng() < INVADER_FIRE_PER_SEC * dt) {
      world.bullets.push({
        x: Math.round(inv.x + INVADER_SIZE.w / 2),
        y: inv.y + INVADER_SIZE.h,
        vy: 90,
        friendly: false,
      });
    }
  }

  const ship = world.ship;
  ship.x += ship.vx * dt;
  if (ship.x < 0 || ship.x > w - SHIP_SIZE.w) {
    ship.x = clamp(ship.x, 0, Math.max(0, w - SHIP_SIZE.w));
    ship.vx = -ship.vx;
  }
  if (world.bullets.length < MAX_BULLETS && rng() < SHIP_FIRE_PER_SEC * dt) {
    world.bullets.push({
      x: Math.round(ship.x + SHIP_SIZE.w / 2),
      y: h - SHIP_SIZE.h - 24,
      vy: -150,
      friendly: true,
    });
  }

  for (const b of world.bullets) b.y += b.vy * dt;
  world.bullets = world.bullets.filter((b) => b.y > -12 && b.y < h + 12);
}
