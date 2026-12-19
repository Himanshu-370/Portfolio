import {
  INVADER_SCALE,
  INVADER_SPRITE,
  SHIP_SCALE,
  SHIP_SIZE,
  SHIP_SPRITE,
  createWorld,
  stepWorld,
  type World,
} from "@/lib/space-bg";

const canvas = document.querySelector<HTMLCanvasElement>("[data-space-bg]");
const ctx = canvas?.getContext("2d");

interface Palette {
  star: string;
  invader: string;
  ship: string;
  enemyShot: string;
  shipShot: string;
  starAlpha: number;
  spriteAlpha: number;
}

// Dark: bright pixels on the warm near-black page. Light: muted ink so text stays the focus.
const PALETTES: Record<"light" | "dark", Palette> = {
  dark: {
    star: "#ededea",
    invader: "#6f90f2",
    ship: "#d99a1f",
    enemyShot: "#6f90f2",
    shipShot: "#d99a1f",
    starAlpha: 0.55,
    spriteAlpha: 0.85,
  },
  light: {
    star: "#151515",
    invader: "#3451b2",
    ship: "#8a5d00",
    enemyShot: "#3451b2",
    shipShot: "#8a5d00",
    starAlpha: 0.28,
    spriteAlpha: 0.45,
  },
};

const palette = (): Palette =>
  document.documentElement.dataset.theme === "light" ? PALETTES.light : PALETTES.dark;

function drawSprite(
  c: CanvasRenderingContext2D,
  sprite: readonly string[],
  x: number,
  y: number,
  scale: number,
): void {
  const ox = Math.round(x);
  const oy = Math.round(y);
  for (let row = 0; row < sprite.length; row++) {
    const line = sprite[row]!;
    for (let col = 0; col < line.length; col++) {
      if (line[col] === "#") c.fillRect(ox + col * scale, oy + row * scale, scale, scale);
    }
  }
}

if (canvas && ctx) {
  const c = ctx;
  const el = canvas;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let world: World;
  let raf = 0;
  let last = 0;

  const draw = (): void => {
    const p = palette();
    c.clearRect(0, 0, world.w, world.h);

    c.globalAlpha = p.starAlpha;
    c.fillStyle = p.star;
    for (const s of world.stars) {
      c.globalAlpha = p.starAlpha * s.alpha;
      c.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }

    c.globalAlpha = p.spriteAlpha;
    for (const b of world.bullets) {
      c.fillStyle = b.friendly ? p.shipShot : p.enemyShot;
      c.fillRect(Math.round(b.x), Math.round(b.y), 2, 8);
    }
    c.fillStyle = p.invader;
    for (const inv of world.invaders) drawSprite(c, INVADER_SPRITE, inv.x, inv.y, INVADER_SCALE);
    c.fillStyle = p.ship;
    drawSprite(c, SHIP_SPRITE, world.ship.x, world.h - SHIP_SIZE.h - 12, SHIP_SCALE);
    c.globalAlpha = 1;
  };

  const frame = (now: number): void => {
    stepWorld(world, (now - last) / 1000, Math.random);
    last = now;
    draw();
    raf = requestAnimationFrame(frame);
  };

  const stop = (): void => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const start = (): void => {
    if (raf || reduceMotion.matches || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    world = createWorld(w, h, Math.random);
    draw(); // static frame; also what reduced-motion visitors see
  };

  let resizeTimer: number | undefined;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 150);
  });
  window.addEventListener("themechange", draw);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  reduceMotion.addEventListener("change", () => (reduceMotion.matches ? stop() : start()));

  resize();
  start();
}
