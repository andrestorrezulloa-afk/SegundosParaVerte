"use strict";

const canvas = document.getElementById("bouquet");
const ctx = canvas.getContext("2d");
const COLS = 72;
const ROWS = 64;
const CELL_W = 10;
const CELL_H = 13;
const WIDTH = COLS * CELL_W;
const HEIGHT = ROWS * CELL_H;
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

const palette = {
  hotPink: "#FF1493",
  pastelPink: "#FF85C8",
  lightPink: "#FFB7D5",
  fuchsia: "#FF00AA",
  lilac: "#C77DFF",
  violet: "#9D4EDD",
  yellow: "#FFE66D",
  sky: "#74DFFF",
  paleSky: "#A5EAFF",
  blue: "#38BDF8",
  mint: "#80FFB0",
  white: "#FFF5FC",
  gold: "#FFC247",
  leaf: "#4CD889",
};

const flowers = [
  { type: "rose", x: 17, y: 17, radius: 7.2, colors: [palette.hotPink, palette.pastelPink, palette.lightPink] },
  { type: "hydrangea", x: 35, y: 13, radius: 8.4, colors: [palette.sky, palette.paleSky, palette.blue] },
  { type: "lily", x: 54, y: 17, radius: 7.7, petals: 6, rotation: .18, colors: [palette.paleSky, palette.white, palette.sky] },
  { type: "tulip", x: 24, y: 27, radius: 6.8, colors: [palette.fuchsia, palette.pastelPink, palette.hotPink] },
  { type: "daisy", x: 37, y: 27, radius: 6.8, petals: 10, rotation: .2, colors: [palette.sky, palette.white, palette.paleSky] },
  { type: "rose", x: 50, y: 27, radius: 6.7, colors: [palette.violet, palette.lilac, palette.pastelPink] },
  { type: "filler", x: 10, y: 27, radius: 2.8, petals: 6, rotation: .2, colors: [palette.paleSky, palette.sky, palette.blue] },
  { type: "filler", x: 62, y: 28, radius: 2.8, petals: 6, rotation: .4, colors: [palette.pastelPink, palette.lightPink, palette.hotPink] },
  { type: "filler", x: 45, y: 19, radius: 2.5, petals: 6, rotation: .1, colors: [palette.sky, palette.paleSky, palette.lilac] },
];

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function progress(elapsed, start, duration) {
  const value = clamp((elapsed - start) / duration);
  return 1 - (1 - value) ** 3;
}

function noise(x, y, seed = 0) {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

function addCell(map, x, y, char, color, reveal = 0) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS || char === " ") return;
  map.set(`${x},${y}`, { x, y, char, color, reveal });
}

function drawText(map, x, y, lines, color, revealByRow = false) {
  lines.forEach((line, row) => {
    [...line].forEach((char, column) => {
      addCell(map, x + column, y + row, char, color, revealByRow ? row / Math.max(1, lines.length - 1) : 0);
    });
  });
}

function stemPoint(flower, index, t) {
  const curve = t * t * (3 - 2 * t);
  return {
    x: 36 + (flower.x - 36) * curve + Math.sin(Math.PI * t) * (index - 4) * .34,
    y: 59 + (flower.y + 1 - 59) * t,
  };
}

function makeStems() {
  const map = new Map();
  flowers.forEach((flower, index) => {
    for (let step = 0; step <= 100; step += 1) {
      const t = step / 100;
      const point = stemPoint(flower, index, t);
      const next = stemPoint(flower, index, Math.min(1, t + .02));
      const char = next.x - point.x > .08 ? "/" : next.x - point.x < -.08 ? "\\" : "|";
      addCell(map, point.x, point.y, char, step % 5 === 0 ? palette.mint : palette.leaf, t);
    }
  });
  return [...map.values()];
}

function makeLeaves() {
  const map = new Map();
  flowers.forEach((flower, index) => {
    [.39, .59].forEach((stemT, leafIndex) => {
      const root = stemPoint(flower, index, stemT);
      const side = (index + leafIndex) % 2 === 0 ? -1 : 1;
      const length = 7 + ((index + leafIndex) % 3);
      const vx = side * length;
      const vy = leafIndex === 0 ? -3.2 : -1.8;
      const axisLength = Math.hypot(vx, vy);

      for (let y = Math.floor(root.y - 6); y <= Math.ceil(root.y + 5); y += 1) {
        for (let x = Math.floor(root.x - length - 2); x <= Math.ceil(root.x + length + 2); x += 1) {
          const px = x - root.x;
          const py = y - root.y;
          const along = (px * vx + py * vy) / (axisLength * axisLength);
          const across = (-px * vy + py * vx) / axisLength;
          const halfWidth = 2.5 * Math.sin(Math.PI * along) ** .75;
          if (along < 0 || along > 1 || Math.abs(across) > halfWidth) continue;
          const edge = Math.abs(across) > halfWidth - .75;
          const char = edge ? "." : Math.abs(across) < .45 ? "+" : noise(x, y, index) > .45 ? "#" : "x";
          addCell(map, x, y, char, edge ? palette.mint : palette.leaf, along);
        }
      }
    });
  });

  // Hojas amplias que sobresalen de la envoltura y enmarcan el ramo.
  [
    { x: 23, y: 37, vx: -14, vy: -8 },
    { x: 49, y: 37, vx: 14, vy: -8 },
    { x: 30, y: 41, vx: -13, vy: -5 },
    { x: 42, y: 41, vx: 13, vy: -5 },
    { x: 31, y: 35, vx: -8, vy: -7 },
    { x: 41, y: 35, vx: 8, vy: -7 },
  ].forEach((leaf, index) => {
    const axis = Math.hypot(leaf.vx, leaf.vy);
    for (let y = leaf.y - 11; y <= leaf.y + 5; y += 1) {
      for (let x = leaf.x - 21; x <= leaf.x + 21; x += 1) {
        const dx = x - leaf.x;
        const dy = y - leaf.y;
        const along = (dx * leaf.vx + dy * leaf.vy) / (axis * axis);
        if (along < 0 || along > 1) continue;
        const across = (-dx * leaf.vy + dy * leaf.vx) / axis;
        const halfWidth = 3.5 * Math.sin(Math.PI * along) ** .8;
        if (Math.abs(across) > halfWidth) continue;
        const edge = Math.abs(across) > halfWidth - .7;
        const char = edge ? "." : Math.abs(across) < .45 ? "+" : noise(x, y, index + 12) > .5 ? "#" : "x";
        addCell(map, x, y, char, edge ? palette.mint : palette.leaf, along);
      }
    }
  });
  return [...map.values()];
}

function makeWrapper() {
  const map = new Map();
  for (let y = 32; y <= 61; y += 1) {
    const t = (y - 32) / 29;
    const contraction = t < .38
      ? .1 * (t / .38) ** 1.35
      : .1 + .9 * ((t - .38) / .62) ** 1.45;
    const left = Math.round(9 + 27 * contraction + Math.sin(y * .52) * .7);
    const right = Math.round(63 - 27 * contraction + Math.sin(y * .43 + 1) * .7);
    for (let x = left; x <= right; x += 1) {
      const top = 32 + Math.round(2.2 * (1 - Math.abs((x - 36) / 28)) + Math.sin(x * .32) * .45);
      if (y < top) continue;
      const edge = x === left || x === right || y === top;
      const foldLeft = 23 + 13 * contraction ** .7 + Math.sin(y * .28) * .4;
      const foldRight = 49 - 13 * contraction ** .7 + Math.sin(y * .33) * .4;
      const fold = Math.abs(x - foldLeft) < .8 || Math.abs(x - foldRight) < .8;
      const fleck = noise(x, y, 4);
      const char = edge ? "#" : fold ? "+" : fleck > .8 ? "*" : fleck > .38 ? ":" : ".";
      const color = edge ? palette.pastelPink : fold ? palette.white : fleck > .65 ? palette.lilac : palette.violet;
      addCell(map, x, y, char, color, 1 - t);
    }
  }
  return [...map.values()];
}

function makeBow() {
  const map = new Map();
  drawText(map, 28, 53, [" .-@@-. .-@@-. ", "(@@@@@)x(@@@@@)", " '-@@-'|'-@@-' "], palette.hotPink, true);
  drawText(map, 31, 56, [" \\   |   / ", "  \\  |  /  ", "   \\ | /   ", "    \\|/    "], palette.pastelPink, true);
  const knot = map.get("35,54");
  if (knot) knot.color = palette.yellow;
  return [...map.values()];
}

function makeRose(flower, index) {
  const map = new Map();
  const radius = flower.radius;
  const reach = Math.ceil(radius * 1.4);
  for (let y = flower.y - reach; y <= flower.y + reach; y += 1) {
    for (let x = flower.x - reach; x <= flower.x + reach; x += 1) {
      const dx = (x - flower.x) * .78;
      const dy = y - flower.y;
      const distance = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const edge = radius * (1 + .08 * Math.sin(angle * 5 + index) + .055 * Math.sin(angle * 9));
      if (distance > edge || (distance > radius * .79 && Math.sin(angle * 7 + distance) > .86)) continue;
      const ring = distance / radius;
      const fold = Math.sin(angle * 3.4 + distance * .88 + Math.sin(angle * 5) * .5);
      const texture = noise(x, y, index);
      const char = ring > .84 ? texture > .5 ? "." : ":" : fold > .43 ? "@" : fold < -.38 ? "x" : texture > .5 ? "#" : "*";
      const color = ring < .18 && texture > .7 ? palette.gold : ring > .73 ? flower.colors[2] : fold > .25 ? flower.colors[1] : flower.colors[0];
      addCell(map, x, y, char, color, clamp((distance - radius * .08) / radius));
    }
  }
  return [...map.values()];
}

function makeHydrangea(flower, index) {
  const map = new Map();
  const radius = flower.radius;
  const florets = [
    [-.55, -.48], [0, -.68], [.55, -.48],
    [-.78, -.05], [-.27, -.15], [.27, -.13], [.79, -.02],
    [-.58, .43], [-.05, .48], [.49, .45],
  ];
  florets.forEach(([fx, fy], floretIndex) => {
    const centerX = flower.x + fx * radius / .78;
    const centerY = flower.y + fy * radius;
    const size = radius * (floretIndex % 3 === 0 ? .28 : .25);
    for (let y = Math.floor(centerY - size * 2); y <= Math.ceil(centerY + size * 2); y += 1) {
      for (let x = Math.floor(centerX - size * 2.4); x <= Math.ceil(centerX + size * 2.4); x += 1) {
        const dx = (x - centerX) * .78;
        const dy = y - centerY;
        const distance = Math.hypot(dx, dy);
        const reveal = clamp(Math.hypot(fx, fy) * .44 + distance / (size * 1.8) * .56);
        if (distance < size * .3) {
          addCell(map, x, y, "o", floretIndex % 3 === 0 ? palette.yellow : palette.gold, reveal);
          continue;
        }
        let score = Infinity;
        for (let petal = 0; petal < 4; petal += 1) {
          const angle = petal * Math.PI / 2 + .18 * floretIndex;
          const radial = dx * Math.cos(angle) + dy * Math.sin(angle) - size * .68;
          const across = -dx * Math.sin(angle) + dy * Math.cos(angle);
          score = Math.min(score, (radial / (size * .74)) ** 2 + (across / (size * .52)) ** 2);
        }
        if (score > 1) continue;
        const color = score > .7 ? flower.colors[1] : flower.colors[(floretIndex + index) % flower.colors.length];
        const char = score > .78 ? "." : noise(x, y, floretIndex) > .5 ? "@" : "+";
        addCell(map, x, y, char, color, reveal);
      }
    }
  });
  return [...map.values()];
}

function makeLily(flower, index) {
  const map = new Map();
  const radius = flower.radius;
  const reach = Math.ceil(radius * 1.55);
  for (let y = flower.y - reach; y <= flower.y + reach; y += 1) {
    for (let x = flower.x - reach; x <= flower.x + reach; x += 1) {
      const dx = (x - flower.x) * .78;
      const dy = y - flower.y;
      let score = Infinity;
      let rib = Infinity;
      let petalIndex = 0;
      for (let petal = 0; petal < flower.petals; petal += 1) {
        const angle = flower.rotation + petal * Math.PI * 2 / flower.petals;
        const radial = dx * Math.cos(angle) + dy * Math.sin(angle) - radius * .38;
        const across = -dx * Math.sin(angle) + dy * Math.cos(angle);
        const candidate = (radial / (radius * .97)) ** 2 + (across / (radius * .28)) ** 2;
        if (candidate < score) { score = candidate; rib = Math.abs(across); petalIndex = petal; }
      }
      if (score > 1) continue;
      const distance = Math.hypot(dx, dy);
      const char = score > .82 ? "." : rib < radius * .07 ? "#" : noise(x, y, index) > .5 ? "*" : "x";
      const color = score > .8 ? flower.colors[2] : rib < radius * .07 ? flower.colors[1] : flower.colors[petalIndex % 2 ? 0 : 2];
      addCell(map, x, y, char, color, clamp((distance - radius * .1) / (radius * 1.2)));
    }
  }
  for (const [dx, dy] of [[0, 0], [-1, -1], [1, -1], [0, -2]]) {
    addCell(map, flower.x + dx, flower.y + dy, dy === -2 ? "o" : "+", palette.yellow, 0);
  }
  return [...map.values()];
}

function makeFlower(flower, index) {
  if (flower.type === "rose") return makeRose(flower, index);
  if (flower.type === "hydrangea") return makeHydrangea(flower, index);
  if (flower.type === "lily") return makeLily(flower, index);
  const map = new Map();
  const radius = flower.radius;
  const reach = Math.ceil(radius * 1.65);
  for (let y = flower.y - reach; y <= flower.y + reach; y += 1) {
    for (let x = flower.x - reach; x <= flower.x + reach; x += 1) {
      const dx = (x - flower.x) * .78;
      const dy = y - flower.y;
      const distance = Math.hypot(dx, dy);

      if (flower.type === "tulip") {
        const u = dx / radius;
        const v = dy / radius;
        const bodyWidth = .82 - .64 * ((v + .3) / 1.05);
        const inCup = v >= -.3 && v <= .75 && Math.abs(u) <= bodyWidth;
        let inTip = false;
        for (const tip of [-.56, 0, .56]) {
          const top = tip === 0 ? -1.22 : -1.06;
          const tipProgress = (v - top) / (-.2 - top);
          if (tipProgress >= 0 && tipProgress <= 1 && Math.abs(u - tip) <= .31 * tipProgress ** .78) {
            inTip = true;
          }
        }
        if (!inCup && !inTip) continue;

        const goldCenter = Math.abs(u) < .19 && v > .12 && v < .38;
        const edge = inCup && Math.abs(Math.abs(u) - bodyWidth) < .13;
        const texture = noise(x, y, index);
        const char = goldCenter ? "o" : edge ? ":" : inTip ? texture > .5 ? "#" : "x" : texture > .5 ? "@" : "*";
        const tone = u < -.16 ? 0 : u > .16 ? 2 : 1;
        const color = goldCenter ? palette.gold : flower.colors[tone];
        addCell(map, x, y, char, color, clamp((distance - radius * .12) / (radius * 1.18)));
        continue;
      }

      const centerSize = flower.type === "long" ? .21 : flower.type === "filler" ? .3 : .26;
      const center = distance / (radius * centerSize);
      if (center <= 1) {
        const char = center < .52 ? "@" : noise(x, y, index) > .45 ? "o" : "#";
        addCell(map, x, y, char, center < .55 ? palette.yellow : palette.gold, 0);
        continue;
      }

      const long = flower.type === "long";
      const filler = flower.type === "filler";
      const offset = radius * (filler ? .43 : long ? .53 : .58);
      const length = radius * (filler ? .65 : long ? .93 : .67);
      const width = radius * (filler ? .32 : long ? .25 : .23);
      let petalScore = Infinity;
      let petalIndex = 0;
      for (let petal = 0; petal < flower.petals; petal += 1) {
        const angle = flower.rotation + petal * Math.PI * 2 / flower.petals;
        const radial = dx * Math.cos(angle) + dy * Math.sin(angle) - offset;
        const sideways = -dx * Math.sin(angle) + dy * Math.cos(angle);
        const score = (radial / length) ** 2 + (sideways / width) ** 2;
        if (score < petalScore) { petalScore = score; petalIndex = petal; }
      }
      if (petalScore > 1) continue;
      const texture = noise(x, y, index + petalIndex);
      const char = petalScore > .83 ? texture > .5 ? "." : ":" : petalScore > .5 ? texture > .5 ? "+" : "x" : long ? "@" : "*";
      const tone = petalScore > .78 ? 1 : petalIndex % 3 === 0 ? 2 : 0;
      const reveal = clamp((distance - radius * .16) / (radius * (long ? 1.3 : 1.12)));
      addCell(map, x, y, char, flower.colors[tone], reveal);
    }
  }
  return [...map.values()];
}

const ambientPatterns = [
  ".", ":", "*", "+", "x", "X", "o", "O", "@", "#", "~", "-", "=", "/",
  "++", "+++", "**", "xo", "(o)", "*:*", "x+x", ".+.", "/+\\",
  "  +  \n +++ \n  +  ", "  .  \n .+. \n  .  ", " x \nx x\n x ",
];
const heartOutlines = {
  small: [" /\\ /\\ ", "(  V  )", " \\   / ", "  \\ /  ", "   V   "],
  medium: ["  /\\   /\\  ", " /  \\ /  \\ ", "(    V    )", " \\       / ", "  \\     /  ", "   \\   /   ", "    \\ /    ", "     V     "],
};

function makeSparkles() {
  return Array.from({ length: 184 }, (_, index) => ({
    x: noise(index, 1),
    y: noise(index, 2),
    speed: .002 + noise(index, 3) * .012,
    drift: (noise(index, 6) - .5) * .006,
    phase: noise(index, 4) * Math.PI * 2,
    size: index % 9 === 0 ? 13 : 8 + noise(index, 5) * 4,
    pattern: ambientPatterns[index % ambientPatterns.length],
    color: [palette.hotPink, palette.yellow, palette.sky, palette.lilac, palette.white, palette.paleSky][index % 6],
  }));
}

function makeHearts() {
  return Array.from({ length: 68 }, (_, index) => ({
    x: noise(index, 11),
    y: noise(index, 12),
    speed: .009 + noise(index, 13) * .019,
    drift: (noise(index, 14) - .5) * .014,
    wobble: .008 + noise(index, 15) * .012,
    phase: noise(index, 16) * Math.PI * 2,
    frequency: .45 + noise(index, 17) * .38,
    size: index % 6 === 0 ? "medium" : "small",
    kind: index % 3 === 0 ? "outline" : "text",
    color: [palette.pastelPink, palette.hotPink, palette.lilac, palette.paleSky, palette.white][index % 5],
  }));
}

const stems = makeStems();
const leaves = makeLeaves();
const wrapper = makeWrapper();
const bow = makeBow();
const blossoms = flowers.map(makeFlower);
const sparkles = makeSparkles();
const hearts = makeHearts();
const startedAt = performance.now();
const viewport = { width: 0, height: 0, dpr: 1, scale: 1, x: 0, y: 0 };
let lastFrame = -Infinity;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  viewport.width = rect.width || window.innerWidth;
  viewport.height = rect.height || window.innerHeight;
  viewport.dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.max(1, Math.round(viewport.width * viewport.dpr));
  canvas.height = Math.max(1, Math.round(viewport.height * viewport.dpr));
  const mobile = viewport.width <= 600;
  const availableHeight = Math.max(1, viewport.height - (mobile ? 100 : 78));
  viewport.scale = Math.min(viewport.width * (mobile ? 1.1 : .96) / WIDTH, availableHeight * (mobile ? .9 : .95) / HEIGHT);
  viewport.x = (viewport.width - WIDTH * viewport.scale) / 2;
  viewport.y = (availableHeight - HEIGHT * viewport.scale) / 2;
  render(motionQuery.matches ? 10000 : performance.now() - startedAt);
}

function drawCells(cells, amount, time, glow = 0, motion = null, origin = null) {
  if (amount <= 0) return;
  ctx.shadowBlur = glow;
  const growth = origin ? .45 + .55 * amount : 1;
  const ambient = time > 6800;
  for (const cell of cells) {
    if (cell.reveal > amount) continue;
    ctx.fillStyle = cell.color;
    ctx.shadowColor = cell.color;
    ctx.globalAlpha = .82 + .18 * Math.sin(time * .0018 + cell.x * .23 + cell.y * .17);
    const x = origin ? origin.x + (cell.x - origin.x) * growth : cell.x;
    const y = origin ? origin.y + (cell.y - origin.y) * growth : cell.y;
    const petalFlutter = ambient && origin ? Math.sin(time * .0022 + cell.x * .37 + cell.y * .31) * .19 * cell.reveal : 0;
    const leafFlutter = ambient && cells === leaves ? Math.sin(time * .0016 + cell.x * .16 + cell.y * .22) * .25 * cell.reveal : 0;
    const stemFlutter = ambient && cells === stems ? Math.sin(time * .0012 + cell.y * .09) * .24 * cell.reveal : 0;
    const localAngle = motion?.angle || 0;
    const rotatedX = origin ? origin.x + (x - origin.x) * Math.cos(localAngle) - (y - origin.y) * Math.sin(localAngle) : x;
    const rotatedY = origin ? origin.y + (x - origin.x) * Math.sin(localAngle) + (y - origin.y) * Math.cos(localAngle) : y;
    ctx.fillText(cell.char,
      (rotatedX + (motion?.x || 0) + petalFlutter + leafFlutter + stemFlutter) * CELL_W + CELL_W / 2,
      (rotatedY + (motion?.y || 0)) * CELL_H + CELL_H / 2);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function wrapUnit(value) {
  return (value % 1 + 1) % 1;
}

function drawSparkles(elapsed) {
  const appear = progress(elapsed, 0, 900);
  if (appear <= 0) return;
  const time = elapsed / 1000;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  sparkles.forEach((particle, index) => {
    if (viewport.width < 600 && index % 5 === 0) return;
    const x = wrapUnit(particle.x + time * particle.drift + Math.sin(time * .31 + particle.phase) * .008) * viewport.width;
    const y = wrapUnit(particle.y - time * particle.speed) * viewport.height;
    ctx.font = `bold ${particle.size}px "Courier New", monospace`;
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = 3;
    const behindBouquet = Math.abs(x - viewport.width / 2) < viewport.width * .23 && y > viewport.height * .12 && y < viewport.height * .86;
    const behindText = (y < 62 || y > viewport.height - 75) && Math.abs(x - viewport.width / 2) < viewport.width * .4;
    const dim = behindText ? .25 : behindBouquet ? .5 : 1;
    ctx.globalAlpha = appear * dim * (.36 + .36 * Math.sin(time * (1.1 + index % 4 * .13) + particle.phase) ** 2);
    const lines = particle.pattern.split("\n");
    lines.forEach((line, row) => ctx.fillText(line, x, y + (row - (lines.length - 1) / 2) * particle.size * .78));
  });
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawHearts(elapsed) {
  const appear = progress(elapsed, 300, 1200);
  if (appear <= 0) return;
  const time = elapsed / 1000;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  hearts.forEach((heart) => {
    const x = wrapUnit(heart.x + time * heart.drift + Math.sin(time * heart.frequency + heart.phase) * heart.wobble) * viewport.width;
    const y = wrapUnit(heart.y - time * heart.speed) * viewport.height;
    const behindBouquet = Math.abs(x - viewport.width / 2) < viewport.width * .25 && y > viewport.height * .1 && y < viewport.height * .82;
    const behindCaption = y > viewport.height - 100 && Math.abs(x - viewport.width / 2) < viewport.width * .45;
    if (behindCaption) return;
    const dim = behindBouquet ? .32 : 1;
    const medium = heart.size === "medium";
    const fontSize = heart.kind === "outline" ? (medium ? 10 : 9) : (medium ? 21 : 12);
    ctx.font = `bold ${fontSize}px "Courier New", monospace`;
    ctx.fillStyle = heart.color;
    ctx.shadowColor = heart.color;
    ctx.shadowBlur = medium ? 5 : 3;
    ctx.globalAlpha = appear * dim * (medium ? .5 : .6) * (.8 + .2 * Math.sin(time * 1.1 + heart.phase));
    if (heart.kind === "outline") {
      const lines = heartOutlines[heart.size];
      lines.forEach((line, row) => ctx.fillText(line, x, y + (row - (lines.length - 1) / 2) * fontSize * .82));
    } else {
      ctx.fillText("<3", x, y);
    }
  });
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function render(elapsed) {
  ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
  ctx.clearRect(0, 0, viewport.width, viewport.height);
  drawSparkles(elapsed);
  drawHearts(elapsed);
  ctx.save();
  ctx.translate(viewport.x, viewport.y);
  ctx.scale(viewport.scale, viewport.scale);
  const rocking = progress(elapsed, 3400, 1400);
  const angle = rocking * (Math.sin(elapsed * Math.PI * 2 / 3300) * 3.5 + Math.sin(elapsed * Math.PI * 2 / 6200 + .7) * .45) * Math.PI / 180;
  const pivotX = 36 * CELL_W;
  const pivotY = 59 * CELL_H;
  ctx.translate(pivotX, pivotY);
  ctx.rotate(angle);
  ctx.translate(-pivotX, -pivotY);
  ctx.font = 'bold 13px "Courier New", Consolas, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  drawCells(stems, progress(elapsed, 350, 2100), elapsed, 2);
  drawCells(wrapper, progress(elapsed, 550, 1900), elapsed, 1);
  drawCells(leaves, progress(elapsed, 1650, 1500), elapsed, 3);
  drawCells(bow, progress(elapsed, 1900, 800), elapsed, 4);
  blossoms.forEach((cells, index) => {
    const bloom = progress(elapsed, 2900 + index * 240, 1800);
    const ambient = progress(elapsed, 6400, 800);
    const motion = {
      x: ambient * (Math.sin(elapsed * (.0012 + index * .000035) + index * 1.2) * .78 + Math.sin(elapsed * .00058 + index * .6) * .32),
      y: ambient * Math.sin(elapsed * (.0013 + index * .000025) + index * 1.45) * .3,
      angle: ambient * Math.sin(elapsed * (.0014 + index * .00003) + index * 1.1) * .024,
    };
    drawCells(cells, bloom, elapsed, 5, motion, flowers[index]);
  });
  ctx.restore();
}

function frame(now) {
  if (now - lastFrame >= 30) {
    render(now - startedAt);
    lastFrame = now;
  }
  requestAnimationFrame(frame);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
if (!motionQuery.matches) requestAnimationFrame(frame);
