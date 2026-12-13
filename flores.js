"use strict";

const canvas = document.getElementById("bouquet");
const ctx = canvas.getContext("2d");
const COLS = 72;
const ROWS = 64;
const CELL_W = 10;
const CELL_H = 13;
const WIDTH = COLS * CELL_W;
const HEIGHT = ROWS * CELL_H;
const BG_CELL_W = 10;
const BG_CELL_H = 14;
const BG_TICK_MS = 100;
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const heading = document.querySelector(".terminal-heading");
const dedication = document.getElementById("dedication");
const targetTime = Date.parse("2026-12-15T18:30:00-04:00");
const numberFormat = new Intl.NumberFormat("es-BO");
const textColors = ["#80DFFF", "#FF85C8", "#C77DFF", "#FFE66D"];
const terminalLines = [
  { element: document.getElementById("counter-label"), delay: 0, step: 45 },
  { element: document.getElementById("counter-time"), delay: 450, step: 43 },
  { element: document.getElementById("counter-total"), delay: 850, step: 43 },
  { element: document.getElementById("page-title"), delay: 1300, step: 65 },
  { element: dedication, delay: 7000, step: 70 },
  { element: document.getElementById("final-message"), delay: 0, step: 55 },
];
let lastTerminalTick = -1;
let countdownTimeout;

function setTerminalText(line, value) {
  if (line.text === value) return;
  line.text = value;
  line.spans = [...value].map((character) => {
    const span = document.createElement("span");
    span.textContent = character;
    span.style.visibility = "hidden";
    return span;
  });
  line.element.replaceChildren(...line.spans);
  lastTerminalTick = -1;
}

function updateTerminal(elapsed) {
  const tick = Math.floor(elapsed / 70);
  if (tick === lastTerminalTick) return;
  lastTerminalTick = tick;
  terminalLines.forEach((line, lineIndex) => {
    if (line.element.hidden) return;
    const count = motionQuery.matches ? line.spans.length : Math.max(0, Math.min(line.spans.length, Math.floor((elapsed - line.delay) / line.step) + 1));
    const active = Math.floor(elapsed / 140 + lineIndex * 3) % line.spans.length;
    const color = textColors[Math.floor(elapsed / 700 + lineIndex) % textColors.length];
    line.spans.forEach((span, index) => {
      span.style.visibility = index < count ? "visible" : "hidden";
      span.style.color = index === active && span.textContent.trim() ? color : "#f5f5f5";
    });
  });
}

function updateCountdown() {
  const remaining = Math.max(0, targetTime - Date.now());
  const totalSeconds = Math.ceil(remaining / 1000);
  const days = String(Math.floor(totalSeconds / 86400)).padStart(2, "0");
  const hours = String(Math.floor(totalSeconds % 86400 / 3600)).padStart(2, "0");
  const minutes = String(Math.floor(totalSeconds % 3600 / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  setTerminalText(terminalLines[1], `${days}d : ${hours}h : ${minutes}m : ${seconds}s`);
  setTerminalText(terminalLines[2], `${numberFormat.format(totalSeconds)} segundos para verte`);
  const finalMessage = terminalLines[5].element;
  const wasHidden = finalMessage.hidden;
  finalMessage.hidden = totalSeconds > 0;
  if (wasHidden !== finalMessage.hidden && viewport.width) resizeCanvas();
  updateTerminal(performance.now() - startedAt);
  clearTimeout(countdownTimeout);
  if (totalSeconds > 0) countdownTimeout = setTimeout(updateCountdown, (remaining % 1000) || 1000);
}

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
  paper: "#8B5B46",
  paperLight: "#B47B59",
  paperShade: "#513944",
};

const flowers = [
  { type: "rose", x: 16, y: 16, radius: 6.3, colors: [palette.hotPink, palette.pastelPink, palette.lightPink] },
  { type: "hydrangea", x: 35, y: 12, radius: 7.5, colors: [palette.sky, palette.paleSky, palette.blue] },
  { type: "lily", x: 55, y: 16, radius: 6.7, petals: 6, rotation: .18, colors: [palette.paleSky, palette.white, palette.sky] },
  { type: "tulip", x: 23, y: 27, radius: 5.9, colors: [palette.fuchsia, palette.pastelPink, palette.hotPink] },
  { type: "daisy", x: 38, y: 28, radius: 5.8, petals: 10, rotation: .2, colors: [palette.sky, palette.white, palette.paleSky] },
  { type: "rose", x: 52, y: 27, radius: 5.9, colors: [palette.violet, palette.lilac, palette.pastelPink] },
  { type: "filler", x: 9, y: 27, radius: 2.5, petals: 6, rotation: .2, colors: [palette.paleSky, palette.sky, palette.blue] },
  { type: "filler", x: 63, y: 27, radius: 2.5, petals: 6, rotation: .4, colors: [palette.pastelPink, palette.lightPink, palette.hotPink] },
  { type: "filler", x: 45, y: 18, radius: 2.1, petals: 6, rotation: .1, colors: [palette.sky, palette.paleSky, palette.lilac] },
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
          const halfWidth = 2.1 * Math.sin(Math.PI * along) ** .75;
          if (along < 0 || along > 1 || Math.abs(across) > halfWidth) continue;
          const edge = Math.abs(across) > halfWidth - .75;
          if (!edge && noise(x, y, index + 30) < .28) continue;
          const char = edge ? "." : Math.abs(across) < .45 ? "+" : noise(x, y, index) > .45 ? "x" : ":";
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
        const halfWidth = 2.8 * Math.sin(Math.PI * along) ** .8;
        if (Math.abs(across) > halfWidth) continue;
        const edge = Math.abs(across) > halfWidth - .7;
        if (!edge && noise(x, y, index + 40) < .3) continue;
        const char = edge ? "." : Math.abs(across) < .45 ? "+" : noise(x, y, index + 12) > .5 ? "x" : ":";
        addCell(map, x, y, char, edge ? palette.mint : palette.leaf, along);
      }
    }
  });
  return [...map.values()];
}

function wrapperBounds(y) {
  if (y < 34 || y > 55) return null;
  const t = (y - 34) / 21;
  const contraction = .06 + .94 * t ** 1.35;
  const left = Math.round(13 + 22 * contraction + Math.sin(y * .45) * .7);
  const right = Math.round(59 - 22 * contraction + Math.sin(y * .39 + 1) * .7);
  return { t, contraction, left, right };
}

function makeWrapper() {
  const map = new Map();
  for (let y = 34; y <= 55; y += 1) {
    const { t, contraction, left, right } = wrapperBounds(y);
    for (let x = left; x <= right; x += 1) {
      const top = 34 + Math.round(1.5 * (1 - Math.abs((x - 36) / 23)) + Math.sin(x * .32) * .45);
      if (y < top) continue;
      const edge = x === left || x === right || y === top;
      const foldLeft = 25 + 10 * contraction ** .7 + Math.sin(y * .28) * .4;
      const foldRight = 47 - 10 * contraction ** .7 + Math.sin(y * .33) * .4;
      const fold = Math.abs(x - foldLeft) < .8 || Math.abs(x - foldRight) < .8;
      const fleck = noise(x, y, 4);
      if (!edge && !fold && fleck < .36) continue;
      if (edge && fleck < .22) continue;
      const char = edge ? ":" : fold ? "+" : fleck > .88 ? "=" : fleck > .7 ? "-" : fleck > .56 ? ":" : ".";
      const color = edge || fold ? palette.paperLight : fleck > .72 ? palette.paper : palette.paperShade;
      addCell(map, x, y, char, color, 1 - t);
    }
  }
  return [...map.values()];
}

function makeBow() {
  const map = new Map();
  drawText(map, 32, 54, [".-=+=-.", "  \"o\"  "], palette.paperLight, true);
  const knot = map.get("35,55");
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
      const center = ring < .19;
      const petalGap = Math.sin(angle * 6 + ring * 2.4 + index * .3) > .78 && ring > .28;
      if (!center && (petalGap || (ring > .32 && noise(x, y, index + 30) < (ring > .72 ? .2 : .12)))) continue;
      const fold = Math.sin(angle * 3.4 + distance * .88 + Math.sin(angle * 5) * .5);
      const texture = noise(x, y, index);
      const char = center ? (texture > .55 ? "@" : "o") : ring > .78 ? texture > .5 ? "." : ":" : fold > .43 ? "@" : fold < -.38 ? ":" : texture > .5 ? "+" : "x";
      const color = center ? palette.yellow : ring > .73 ? flower.colors[2] : fold > .25 ? flower.colors[1] : flower.colors[0];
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
        if (score > .2 && noise(x, y, floretIndex + 42) < (score > .72 ? .3 : .18)) continue;
        const color = score > .7 ? flower.colors[1] : flower.colors[(floretIndex + index) % flower.colors.length];
        const char = score > .78 ? "." : noise(x, y, floretIndex) > .5 ? "x" : "+";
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
      if (distance > radius * .25 && (noise(x, y, index + 51) < (score > .65 ? .32 : .18) || (rib > radius * .16 && score > .52 && (x + y) % 4 === 0))) continue;
      const char = score > .82 ? "." : rib < radius * .07 ? "+" : noise(x, y, index) > .5 ? "*" : "x";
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
        if (!goldCenter && !edge && (texture < .2 || (v < -.2 && Math.abs(u) < .15))) continue;
        const char = goldCenter ? "o" : edge ? ":" : inTip ? texture > .5 ? "#" : "x" : texture > .5 ? "+" : "*";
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
      if (texture < (petalScore > .65 ? .3 : .17)) continue;
      const char = petalScore > .83 ? texture > .5 ? "." : ":" : petalScore > .5 ? texture > .5 ? "+" : "x" : long ? "@" : "*";
      const tone = petalScore > .78 ? 1 : petalIndex % 3 === 0 ? 2 : 0;
      const reveal = clamp((distance - radius * .16) / (radius * (long ? 1.3 : 1.12)));
      addCell(map, x, y, char, flower.colors[tone], reveal);
    }
  }
  return [...map.values()];
}

const ambientPatterns = [
  ".", ":", "*", "+", "x", "X", "o", "O", "0", "@", "#", "~", "-", "=", "/",
  "++", "+++", "**", "xo", "o*", "(@)", "(o)", "*:*", "x+x", ".+.", "/+\\", "0o0", "=+=", "~*~",
  "  +  \n +++ \n  +  ", "  .  \n .+. \n  .  ", " x \nx x\n x ", " O \nO+O\n O ",
];
const heartOutlines = {
  small: [" /\\ /\\ ", "(  V  )", " \\   / ", "  \\ /  ", "   V   "],
  medium: ["  /\\   /\\  ", " /  \\ /  \\ ", "(    V    )", " \\       / ", "  \\     /  ", "   \\   /   ", "    \\ /    ", "     V     "],
};

function makeSparkles() {
  return Array.from({ length: 238 }, (_, index) => ({
    x: noise(index, 1),
    y: noise(index, 2),
    dx: index % 7 === 0 ? -1 : index % 3 === 0 ? 1 : 0,
    dy: index % 11 === 0 ? 0 : -1,
    period: 1 + Math.floor(noise(index, 3) * 5),
    phaseStep: Math.floor(noise(index, 4) * 12),
    blinkPeriod: 2 + Math.floor(noise(index, 5) * 8),
    size: index % 7 === 0 ? 14 : 12,
    patternIndex: index % ambientPatterns.length,
    color: [palette.white, palette.sky, palette.yellow, palette.hotPink, palette.paleSky, palette.lilac][index % 6],
  }));
}

function makeHearts() {
  return Array.from({ length: 76 }, (_, index) => ({
    x: noise(index, 11),
    y: noise(index, 12),
    dx: index % 4 === 0 ? 1 : index % 9 === 0 ? -1 : 0,
    dy: -1,
    period: 2 + Math.floor(noise(index, 13) * 5),
    phaseStep: Math.floor(noise(index, 16) * 12),
    blinkPeriod: 4 + Math.floor(noise(index, 17) * 8),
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
const viewport = { width: 0, height: 0, dpr: 1, scale: 1, x: 0, y: 0, bgCols: 0, bgRows: 0, headerBottom: 0, captionTop: 0 };
const background = { tick: -1, sparkles: [], hearts: [] };
let lastFrame = -Infinity;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  viewport.width = rect.width || window.innerWidth;
  viewport.height = rect.height || window.innerHeight;
  viewport.bgCols = Math.ceil(viewport.width / BG_CELL_W);
  viewport.bgRows = Math.ceil(viewport.height / BG_CELL_H);
  background.tick = -1;
  viewport.dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.max(1, Math.round(viewport.width * viewport.dpr));
  canvas.height = Math.max(1, Math.round(viewport.height * viewport.dpr));
  const mobile = viewport.width <= 600;
  viewport.headerBottom = heading.getBoundingClientRect().bottom;
  viewport.captionTop = dedication.getBoundingClientRect().top;
  const stageTop = viewport.headerBottom + (mobile ? 8 : 12);
  const stageHeight = Math.max(1, viewport.captionTop - stageTop - (mobile ? 8 : 12));
  viewport.scale = Math.min(viewport.width * (mobile ? .96 : .9) / WIDTH, stageHeight * .98 / HEIGHT);
  viewport.x = (viewport.width - WIDTH * viewport.scale) / 2;
  viewport.y = stageTop + (stageHeight - HEIGHT * viewport.scale) / 2;
  render(motionQuery.matches ? 10000 : performance.now() - startedAt);
}

function drawCells(cells, amount, time, glow = 0, motion = null, origin = null) {
  if (amount <= 0) return;
  ctx.shadowBlur = glow;
  const growth = origin ? .45 + .55 * amount : 1;
  const ambient = time > 6800;
  for (const cell of cells) {
    if (cell.reveal > amount) continue;
    if ((cells === stems || cells === leaves) && cell.y >= 34 && cell.y <= 55) {
      const bounds = wrapperBounds(cell.y);
      if (cell.x >= bounds.left && cell.x <= bounds.right) continue;
    }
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

function wrapGrid(value, size) {
  return (value % size + size) % size;
}

function updateBackground(elapsed) {
  const tick = Math.floor(elapsed / BG_TICK_MS);
  if (tick === background.tick) return;
  background.tick = tick;
  background.sparkles = sparkles.map((mark, index) => {
    const steps = Math.floor((tick + mark.phaseStep) / mark.period);
    const blink = Math.floor((tick + mark.phaseStep) / mark.blinkPeriod);
    return {
      col: wrapGrid(Math.floor(mark.x * viewport.bgCols) + steps * mark.dx, viewport.bgCols),
      row: wrapGrid(Math.floor(mark.y * viewport.bgRows) + steps * mark.dy, viewport.bgRows),
      visible: noise(index, blink, 91) > .18,
      pattern: ambientPatterns[(mark.patternIndex + (index % 8 === 0 ? Math.floor(blink / 3) : 0)) % ambientPatterns.length],
      intensity: noise(index, blink, 92) > .48 ? 1 : .76,
    };
  });
  background.hearts = hearts.map((heart, index) => {
    const steps = Math.floor((tick + heart.phaseStep) / heart.period);
    const blink = Math.floor((tick + heart.phaseStep) / heart.blinkPeriod);
    return {
      col: wrapGrid(Math.floor(heart.x * viewport.bgCols) + steps * heart.dx, viewport.bgCols),
      row: wrapGrid(Math.floor(heart.y * viewport.bgRows) + steps * heart.dy, viewport.bgRows),
      visible: noise(index, blink, 93) > .08,
    };
  });
}

function backgroundCount(total) {
  return Math.min(total, Math.max(24, Math.round(total * Math.min(1, viewport.width * viewport.height / 850000))));
}

function drawSparkles(elapsed) {
  if (elapsed < 100) return;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let index = 0; index < backgroundCount(sparkles.length); index += 1) {
    const mark = sparkles[index];
    const state = background.sparkles[index];
    if (!state.visible) continue;
    const x = (state.col + .5) * BG_CELL_W;
    const y = (state.row + .5) * BG_CELL_H;
    const behindBouquet = Math.abs(x - viewport.width / 2) < viewport.width * .23 && y > viewport.headerBottom && y < viewport.captionTop;
    const behindText = (y < viewport.headerBottom + 6 || y > viewport.captionTop - 6) && (viewport.width < 600 || Math.abs(x - viewport.width / 2) < viewport.width * .43);
    ctx.font = `bold ${mark.size}px "Courier New", monospace`;
    ctx.fillStyle = mark.color;
    ctx.shadowBlur = 0;
    ctx.globalAlpha = state.intensity * (behindText ? .2 : behindBouquet ? .38 : .88);
    const lines = state.pattern.split("\n");
    lines.forEach((line, row) => ctx.fillText(line, x, y + (row - (lines.length - 1) / 2) * BG_CELL_H));
  }
  ctx.globalAlpha = 1;
}

function drawHearts(elapsed) {
  if (elapsed < 300) return;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let index = 0; index < backgroundCount(hearts.length); index += 1) {
    const heart = hearts[index];
    const state = background.hearts[index];
    if (!state.visible) continue;
    const x = (state.col + .5) * BG_CELL_W;
    const y = (state.row + .5) * BG_CELL_H;
    const behindBouquet = Math.abs(x - viewport.width / 2) < viewport.width * .25 && y > viewport.headerBottom && y < viewport.captionTop;
    const behindText = (y < viewport.headerBottom + 6 || y > viewport.captionTop - 6) && (viewport.width < 600 || Math.abs(x - viewport.width / 2) < viewport.width * .45);
    if (behindText) continue;
    const medium = heart.size === "medium";
    const fontSize = heart.kind === "outline" ? (medium ? 10 : 9) : (medium ? 21 : 12);
    ctx.font = `bold ${fontSize}px "Courier New", monospace`;
    ctx.fillStyle = heart.color;
    ctx.shadowBlur = 0;
    ctx.globalAlpha = (behindBouquet ? .32 : .84) * (medium ? .85 : 1);
    if (heart.kind === "outline") {
      const lines = heartOutlines[heart.size];
      lines.forEach((line, row) => ctx.fillText(line, x, y + (row - (lines.length - 1) / 2) * BG_CELL_H));
    } else {
      ctx.fillText("<3", x, y);
    }
  }
  ctx.globalAlpha = 1;
}

function render(elapsed) {
  ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
  ctx.clearRect(0, 0, viewport.width, viewport.height);
  updateBackground(elapsed);
  drawSparkles(elapsed);
  drawHearts(elapsed);
  ctx.save();
  ctx.translate(viewport.x, viewport.y);
  ctx.scale(viewport.scale, viewport.scale);
  const rocking = progress(elapsed, 3400, 1400);
  const angle = rocking * (Math.sin(elapsed * Math.PI * 2 / 3300) * 2.15 + Math.sin(elapsed * Math.PI * 2 / 6200 + .7) * .3) * Math.PI / 180;
  const pivotX = 36 * CELL_W;
  const pivotY = 32 * CELL_H;
  ctx.translate(pivotX, pivotY);
  ctx.rotate(angle);
  ctx.translate(-pivotX, -pivotY);
  ctx.font = 'bold 13px "Courier New", Consolas, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  drawCells(stems, progress(elapsed, 350, 2100), elapsed, 1);
  drawCells(leaves, progress(elapsed, 1650, 1500), elapsed, 2);
  drawCells(wrapper, progress(elapsed, 550, 1900), elapsed, 0);
  drawCells(bow, progress(elapsed, 1900, 800), elapsed, 0);
  blossoms.forEach((cells, index) => {
    const bloom = progress(elapsed, 2900 + index * 240, 1800);
    const ambient = progress(elapsed, 6400, 800);
    const motion = {
      x: ambient * (Math.sin(elapsed * (.0012 + index * .000035) + index * 1.2) * .78 + Math.sin(elapsed * .00058 + index * .6) * .32),
      y: ambient * Math.sin(elapsed * (.0013 + index * .000025) + index * 1.45) * .3,
      angle: ambient * Math.sin(elapsed * (.0014 + index * .00003) + index * 1.1) * .024,
    };
    drawCells(cells, bloom, elapsed, 3, motion, flowers[index]);
  });
  ctx.restore();
}

function frame(now) {
  if (now - lastFrame >= 30) {
    render(now - startedAt);
    updateTerminal(now - startedAt);
    lastFrame = now;
  }
  requestAnimationFrame(frame);
}

window.addEventListener("resize", resizeCanvas);
terminalLines.forEach((line) => setTerminalText(line, line.element.textContent));
updateCountdown();
resizeCanvas();
if (!motionQuery.matches) requestAnimationFrame(frame);
document.addEventListener("visibilitychange", updateCountdown);
window.addEventListener("pageshow", updateCountdown);
