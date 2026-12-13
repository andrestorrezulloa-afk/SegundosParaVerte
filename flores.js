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
  fuchsia: "#FF00AA",
  lilac: "#C77DFF",
  violet: "#9D4EDD",
  yellow: "#FFE66D",
  sky: "#80DFFF",
  mint: "#80FFB0",
  white: "#FFF5FC",
  gold: "#FFC247",
  leaf: "#4CD889",
};

const flowers = [
  { type: "daisy", x: 14, y: 17, radius: 6.5, petals: 9, rotation: .15, colors: [palette.hotPink, palette.pastelPink, palette.fuchsia] },
  { type: "long", x: 36, y: 11, radius: 7.4, petals: 6, rotation: .18, colors: [palette.lilac, palette.pastelPink, palette.violet] },
  { type: "tulip", x: 58, y: 17, radius: 7.1, colors: [palette.fuchsia, palette.pastelPink, palette.hotPink] },
  { type: "tulip", x: 19, y: 29, radius: 6.5, colors: [palette.pastelPink, palette.hotPink, palette.lilac] },
  { type: "daisy", x: 36, y: 29, radius: 6.1, petals: 8, rotation: .3, colors: [palette.sky, palette.lilac, palette.pastelPink] },
  { type: "long", x: 53, y: 30, radius: 6.7, petals: 5, rotation: .1, colors: [palette.violet, palette.lilac, palette.fuchsia] },
  { type: "filler", x: 7, y: 29, radius: 2.8, petals: 6, rotation: .2, colors: [palette.yellow, palette.pastelPink, palette.hotPink] },
  { type: "filler", x: 65, y: 30, radius: 2.8, petals: 6, rotation: .4, colors: [palette.lilac, palette.sky, palette.pastelPink] },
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
    x: 36 + (flower.x - 36) * curve + Math.sin(Math.PI * t) * (index - 3.5) * .34,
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
    { x: 23, y: 42, vx: -18, vy: -7 },
    { x: 49, y: 42, vx: 18, vy: -7 },
    { x: 30, y: 45, vx: -15, vy: -4 },
    { x: 42, y: 45, vx: 15, vy: -4 },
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
  for (let y = 38; y <= 61; y += 1) {
    const t = (y - 38) / 23;
    const left = Math.round(7 + 28 * t);
    const right = Math.round(65 - 28 * t);
    for (let x = left; x <= right; x += 1) {
      const top = 38 + Math.round(2 * Math.abs((x - 36) / 29) ** 1.4);
      if (y < top) continue;
      const edge = x === left || x === right || y === top;
      const fold = Math.abs(x - (25 + 11 * t)) < .8 || Math.abs(x - (47 - 11 * t)) < .8;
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

function makeFlower(flower, index) {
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

function makeParticles() {
  return Array.from({ length: 27 }, (_, index) => ({
    x: 3 + noise(index, 1) * 66,
    offset: noise(index, 2) * (ROWS + 10),
    speed: .6 + noise(index, 3) * 1.1,
    phase: noise(index, 4) * Math.PI * 2,
    char: index % 5 === 0 ? "<3" : index % 3 === 0 ? "+" : "*",
    color: [palette.hotPink, palette.yellow, palette.sky, palette.lilac, palette.white][index % 5],
  }));
}

const stems = makeStems();
const leaves = makeLeaves();
const wrapper = makeWrapper();
const bow = makeBow();
const blossoms = flowers.map(makeFlower);
const particles = makeParticles();
const startedAt = performance.now();
let lastFrame = -Infinity;

function resizeCanvas() {
  const cssWidth = canvas.getBoundingClientRect().width;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.max(1, Math.round(cssWidth * dpr));
  canvas.height = Math.max(1, Math.round(cssWidth * HEIGHT / WIDTH * dpr));
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  render(motionQuery.matches ? 10000 : performance.now() - startedAt);
}

function drawCells(cells, amount, time, glow = 0, shift = 0) {
  if (amount <= 0) return;
  ctx.shadowBlur = glow;
  for (const cell of cells) {
    if (cell.reveal > amount) continue;
    ctx.fillStyle = cell.color;
    ctx.shadowColor = cell.color;
    ctx.globalAlpha = .86 + .14 * Math.sin(time * .0018 + cell.x * .23 + cell.y * .17);
    ctx.fillText(cell.char, (cell.x + shift) * CELL_W + CELL_W / 2, cell.y * CELL_H + CELL_H / 2);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawParticles(elapsed) {
  const amount = progress(elapsed, 6900, 900);
  if (amount <= 0) return;
  const time = Math.max(0, elapsed - 6900) / 1000;
  ctx.shadowBlur = 7;
  particles.forEach((particle) => {
    const x = particle.x + Math.sin(time * .8 + particle.phase) * 1.5;
    const y = ROWS + 5 - ((particle.offset + time * particle.speed) % (ROWS + 10));
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.globalAlpha = amount * (.6 + .4 * Math.sin(time * 1.4 + particle.phase) ** 2);
    ctx.fillText(particle.char, x * CELL_W, y * CELL_H);
  });
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function render(elapsed) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  ctx.font = 'bold 13px "Courier New", Consolas, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  drawCells(stems, progress(elapsed, 0, 1800), elapsed, 2);
  drawCells(wrapper, progress(elapsed, 0, 1800), elapsed, 1);
  drawCells(leaves, progress(elapsed, 1800, 1200), elapsed, 3);
  drawCells(bow, progress(elapsed, 1050, 700), elapsed, 4);
  blossoms.forEach((cells, index) => {
    const bloom = progress(elapsed, 3000 + index * 300, 1600);
    const sway = elapsed > 6900 ? Math.sin(elapsed * .00065 + index) * .35 : 0;
    drawCells(cells, bloom, elapsed, 5, sway);
  });
  drawParticles(elapsed);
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
