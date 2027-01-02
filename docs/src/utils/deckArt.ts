// The printed artwork for the deck in deckBox3d, drawn to real size. All
// measurements are in millimeters.
import { CanvasTexture, SRGBColorSpace } from "three";
import { SKILL_ICONS } from "./skillIcons";
import { SYMBOLS } from "./symbols";

export interface Pillar {
  name: string;
  icon: string;
  hue: number;
}

/** A skill, with the symbol and color of its pillar. */
export interface Face extends Pillar {
  slug: string;
}

/** A poker-size card, 2.5 by 3.5 inches. */
export const CARD = { width: 63.5, height: 88.9, corner: 4.1 };
/** The outside of the box: a card with a little room around it, deep enough for the deck. */
export const BOX = { width: 68, height: 93, depth: 18 };
/** The cutout in the front of the box. */
export const NOTCH = 9;

/** The paper seal: how wide it is, how far it reaches down the front and across the lid, and the scoop out of its corners. */
export const SEAL = { width: 21, front: 29, top: 16, scoop: 5 };

/** The colors of the card stock and what's printed on it, which are the same in both themes. */
export const STOCK = {
  face: "oklch(0.25 0.035 255)",
  inside: "oklch(0.2 0.03 255)",
  /** The lid, which catches the light. */
  lid: "oklch(0.34 0.045 255)",
  line: "oklch(0.56 0.025 250)",
  print: "oklch(0.74 0.03 250)",
  text: "oklch(0.95 0.015 235)",
  /** The seal, and its ink. */
  paper: "oklch(0.9 0.045 88)",
  ink: "oklch(0.33 0.07 255)",
};

// Sharp enough for the largest box on a high-density screen.
const PX_PER_MM = 12;
// There's a texture for every skill, so they're a little coarser to save memory.
const CARD_PX_PER_MM = 9;
const LINE = 0.28;

type Pen = CanvasRenderingContext2D;

/** Draws on something `width` by `height` mm. */
export function print(width: number, height: number, draw: (pen: Pen) => void, density = PX_PER_MM): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const pen = canvas.getContext("2d")!;
  pen.scale(canvas.width / width, canvas.height / height);
  pen.lineCap = pen.lineJoin = "round";
  draw(pen);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function frame(pen: Pen, width: number, height: number, inset: number, corner: number) {
  pen.beginPath();
  pen.roundRect(inset, inset, width - 2 * inset, height - 2 * inset, corner);
  pen.stroke();
}

/** Draws a symbol centered on a point. `lines` picks which of its lines to keep. */
function symbol(pen: Pen, icon: string, x: number, y: number, size: number, lines = (_: number) => true, weight = LINE) {
  drawing(pen, SYMBOLS[icon].filter((_, i) => lines(i)), x, y, size, weight);
}

function drawing(pen: Pen, paths: string[], x: number, y: number, size: number, weight: number) {
  const scale = size / 100;
  pen.save();
  pen.translate(x - size / 2, y - size / 2);
  pen.scale(scale, scale);
  pen.lineWidth = weight / scale;
  for (const d of paths) pen.stroke(new Path2D(d));
  pen.restore();
}

// Cards and symbols here are the colors that --fill and --on-fill in global.css work out to.
function symbolRow(pen: Pen, pillars: Pillar[], y: number, size: number, gap: number, width: number) {
  pillars.forEach((pillar, i) => {
    pen.strokeStyle = `oklch(0.87 0.115 ${pillar.hue})`;
    symbol(pen, pillar.icon, width / 2 + (i - (pillars.length - 1) / 2) * gap, y, size, (line) => line % 2 === 0);
  });
}

function write(pen: Pen, text: string, x: number, y: number, size: number, align: CanvasTextAlign = "center") {
  pen.font = `500 ${size}px Allo, sans-serif`;
  pen.letterSpacing = `${-0.025 * size}px`;
  pen.textAlign = align;
  pen.fillText(text, x, y);
}

/** Breaks a name into lines no wider than `room`. */
function wrap(pen: Pen, text: string, size: number, room: number) {
  pen.font = `500 ${size}px Allo, sans-serif`;
  const lines = [""];
  for (const word of text.split(" ")) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (lines.at(-1) && pen.measureText(longer).width > room) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

/** Like PillarCard, but for a skill: its own drawing, and its pillar's symbol before its name. */
export function cardFace({ slug, name, icon, hue }: Face) {
  const { width, height, corner } = CARD;
  return print(width, height, (pen) => {
    const ink = `oklch(0.29 0.085 ${hue})`;
    pen.fillStyle = `oklch(0.87 0.115 ${hue})`;
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = pen.fillStyle = ink;
    pen.lineWidth = LINE * 2;
    frame(pen, width, height, 0, corner);
    pen.lineWidth = LINE * 0.75;
    pen.globalAlpha = 0.32;
    frame(pen, width, height, 3.2, 2.6);
    pen.globalAlpha = 1;
    symbol(pen, icon, 10.6, 10.3, 7.6, (line) => line % 2 === 0);
    wrap(pen, name, 6.2, width - 22).forEach((line, i) => write(pen, line, 16.4, 12.4 + i * 6.8, 6.2, "left"));
    drawing(pen, SKILL_ICONS[slug] ?? SYMBOLS[icon], width / 2, height * 0.57, width * 0.68, LINE * 1.3);
  }, CARD_PX_PER_MM);
}

// Which pillar's symbol goes where on the back of a card.
const BACK = [
  [0, 1, 2],
  [3, 4, 0],
  [1, 2, 1],
  [0, 4, 3],
  [2, 1, 0],
];

/** Every card has the same back, and it looks the same upside down. */
export function cardBack(pillars: Pillar[]) {
  const { width, height, corner } = CARD;
  return print(width, height, (pen) => {
    pen.fillStyle = STOCK.face;
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = STOCK.line;
    pen.lineWidth = LINE * 2;
    frame(pen, width, height, 0, corner);
    pen.lineWidth = LINE;
    pen.globalAlpha = 0.6;
    for (let i = 0; i < 3; i++) frame(pen, width, height, 3.2 + i * 2.2, 2.6 - i * 0.5);
    pen.globalAlpha = 1;
    BACK.forEach((row, y) =>
      row.forEach((which, x) => {
        const { icon } = pillars[which];
        pen.save();
        pen.translate(width / 2 + (x - 1) * 14.4, height / 2 + (y - 2) * 14.4);
        // The lower half is the upper half turned around.
        if (y * 3 + x > 7) pen.rotate(Math.PI);
        pen.strokeStyle = STOCK.print;
        // Just the outline, or for the waves, three of them.
        symbol(pen, icon, 0, 0, 10.5, (line) => (icon === "Waves" ? line % 2 === 0 : line === 0), 0.36);
        pen.restore();
      }),
    );
  }, CARD_PX_PER_MM);
}

export function boxFront(pillars: Pillar[]) {
  const { width, height } = BOX;
  return print(width, height, (pen) => {
    pen.fillStyle = STOCK.face;
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = STOCK.line;
    pen.lineWidth = LINE * 2;
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(width / 2 - NOTCH, 0);
    pen.arc(width / 2, 0, NOTCH, Math.PI, 0, true);
    pen.lineTo(width, 0);
    pen.lineTo(width, height);
    pen.lineTo(0, height);
    pen.closePath();
    pen.stroke();

    // The inner line steps around the notch.
    const inset = 5.5;
    const clear = NOTCH + 4.5;
    const turn = Math.asin(inset / clear);
    pen.lineWidth = LINE;
    pen.globalAlpha = 0.6;
    pen.beginPath();
    pen.moveTo(inset, inset);
    pen.arc(width / 2, 0, clear, Math.PI - turn, turn, true);
    pen.lineTo(width - inset, inset);
    pen.lineTo(width - inset, height - inset);
    pen.lineTo(inset, height - inset);
    pen.closePath();
    pen.stroke();
    pen.globalAlpha = 1;

    pen.fillStyle = STOCK.text;
    write(pen, "Clairvoyance", width / 2, 51, 8.1);
    symbolRow(pen, pillars, 63.5, 7.6, 10.2, width);
  });
}

export function boxBack() {
  const { width, height } = BOX;
  return print(width, height, (pen) => {
    pen.fillStyle = STOCK.face;
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = STOCK.line;
    pen.lineWidth = LINE * 2;
    frame(pen, width, height, 0, 0);
    pen.lineWidth = LINE;
    pen.globalAlpha = 0.6;
    frame(pen, width, height, 5.5, 0);
    pen.globalAlpha = 1;
    pen.fillStyle = STOCK.text;
    ["Your agent", "should have seen", "that coming"].forEach((line, i) => write(pen, line, 11, 19 + i * 6.8, 6, "left"));
    write(pen, "clairvoyance.fyi", 11, height - 11.5, 4.2, "left");
  });
}

/** A narrow side, with the name running down it. */
export function boxSide() {
  const { depth: width, height } = BOX;
  return print(width, height, (pen) => {
    pen.fillStyle = STOCK.face;
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = STOCK.line;
    pen.lineWidth = LINE * 2;
    frame(pen, width, height, 0, 0);
    pen.fillStyle = STOCK.text;
    pen.translate(width / 2, height / 2);
    pen.rotate(Math.PI / 2);
    write(pen, "Clairvoyance", 0, 2, 6);
  });
}

/** Unprinted board: the lid, the bottom and the insides. */
export function board(width: number, height: number, color: string, corners: number | number[] = 0) {
  return print(width, height, (pen) => {
    pen.fillStyle = color;
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = STOCK.line;
    pen.lineWidth = LINE * 2;
    pen.beginPath();
    pen.roundRect(0, 0, width, height, corners);
    pen.stroke();
  });
}

// Strong enough to show on a light page and a dark one.
export const vivid = (hue: number) => `oklch(0.68 0.17 ${hue})`;

/** How wide a `glyph` is, with room around it. */
export const GLYPH_SIZE = 46;

/** A pillar's symbol on its own. */
export function glyph({ icon, hue }: Pillar) {
  return print(GLYPH_SIZE, GLYPH_SIZE, (pen) => {
    pen.strokeStyle = vivid(hue);
    symbol(pen, icon, GLYPH_SIZE / 2, GLYPH_SIZE / 2, 36, undefined, 1);
  }, 8);
}

const GOLD = "oklch(0.72 0.16 65)";
/** How wide the mandala's drawing is, and the radius of its outer ring. */
export const MANDALA = { size: 250, rim: 121 };

/** A dot, to round off the sparks. */
export function spark() {
  return print(1, 1, (pen) => {
    pen.fillStyle = "white";
    pen.beginPath();
    pen.arc(0.5, 0.5, 0.45, 0, 2 * Math.PI);
    pen.fill();
  }, 32);
}

/**
 * A circle of light in three layers, outermost first, to be turned against each
 * other: a banded rim, a lattice of squares, and a rosette.
 */
export function mandala() {
  const middle = MANDALA.size / 2;
  const layer = (draw: (pen: Pen, ring: (radius: number, x?: number, y?: number) => void, around: (count: number, each: (i: number) => void) => void) => void) =>
    print(MANDALA.size, MANDALA.size, (pen) => {
      pen.translate(middle, middle);
      pen.strokeStyle = pen.fillStyle = pen.shadowColor = GOLD;
      pen.shadowBlur = 7;
      pen.lineWidth = 0.8;
      const ring = (radius: number, x = 0, y = 0) => {
        pen.beginPath();
        pen.arc(x, y, radius, 0, 2 * Math.PI);
        pen.stroke();
      };
      const around = (count: number, each: (i: number) => void) => {
        for (let i = 0; i < count; i++) {
          pen.save();
          pen.rotate((i / count) * 2 * Math.PI);
          each(i);
          pen.restore();
        }
      };
      draw(pen, ring, around);
    }, 6);

  return [
    layer((pen, ring, around) => {
      pen.lineWidth = 1.5;
      ring(MANDALA.rim);
      pen.lineWidth = 0.8;
      [117, 103, 100].forEach((radius) => ring(radius));
      // Marks between the rings, like writing in a language nobody reads anymore.
      around(48, (i) => {
        const marks = ["M0 -106V-114M3 -106V-110", "M-3 -107L0 -114 3 -107", "M-3 -110H3M0 -107V-114", "M0 -106.5L3 -110.2 0 -114 -3 -110.2Z"];
        pen.stroke(new Path2D(marks[(i * 7) % 4]));
      });
    }),
    layer((pen, ring, around) => {
      const side = 97 * Math.SQRT1_2;
      // A square turned by 22.5 degrees at a time.
      for (let i = 0; i < 4; i++) {
        pen.save();
        pen.rotate((i * Math.PI) / 8);
        pen.strokeRect(-side, -side, 2 * side, 2 * side);
        pen.restore();
      }
      ring(97);
      ring(66);
      around(24, () => pen.stroke(new Path2D("M0 -66V-71")));
    }),
    layer((pen, ring, around) => {
      around(12, () => ring(31, 0, -31));
      [62, 16, 12].forEach((radius) => ring(radius));
      around(12, () => pen.stroke(new Path2D("M0 -2V-12")));
    }),
  ];
}

/** The rosette from the mandala, as it's engraved on the seal. */
function rosette(pen: Pen) {
  const ring = (radius: number, weight: number, offset = 0) => {
    pen.lineWidth = weight;
    pen.beginPath();
    pen.arc(0, offset, radius, 0, 2 * Math.PI);
    pen.stroke();
  };
  ring(7.9, 0.45);
  ring(7.1, 0.16);
  for (let i = 0; i < 12; i++) {
    ring(3.3, 0.2, -3.3);
    pen.rotate(Math.PI / 6);
  }
  ring(1.3, 0.3);
}

/** Just the seal's rosette, lit up. */
export function sealLight() {
  const { width, front, top } = SEAL;
  return print(width, front + top, (pen) => {
    pen.translate(width / 2, top + front * 0.5);
    pen.strokeStyle = pen.shadowColor = "oklch(0.74 0.17 62)";
    pen.shadowBlur = 9;
    rosette(pen);
    rosette(pen);
  }, 20);
}

/** Engraved like a stamp. The fold is `SEAL.top` from the top. */
export function sealPrint() {
  const { width, front, top } = SEAL;
  const height = front + top;
  return print(width, height, (pen) => {
    pen.fillStyle = STOCK.paper;
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = pen.fillStyle = STOCK.ink;
    const middle = width / 2;

    // Fine waves over the whole thing, as on a banknote.
    pen.lineWidth = 0.1;
    pen.globalAlpha = 0.4;
    for (let i = -2; i < height + 2; i += 0.85) {
      pen.beginPath();
      for (let x = 0; x <= width; x += 0.5) pen.lineTo(x, i + Math.sin(x * 0.9 + i * 0.35) * 0.8);
      pen.stroke();
    }
    pen.globalAlpha = 1;

    // A border that follows the scooped corners.
    for (const [inset, weight] of [[0.9, 0.5], [1.9, 0.18]]) {
      const scoop = SEAL.scoop + inset;
      const [left, right, bottom] = [inset, width - inset, height - inset];
      const across = Math.sqrt(scoop ** 2 - inset ** 2);
      pen.lineWidth = weight;
      pen.beginPath();
      pen.moveTo(left, 0);
      pen.lineTo(left, height - across);
      pen.arc(0, height, scoop, -Math.acos(inset / scoop), -Math.asin(inset / scoop));
      pen.lineTo(width - across, bottom);
      pen.arc(width, height, scoop, Math.PI + Math.asin(inset / scoop), Math.PI + Math.acos(inset / scoop));
      pen.lineTo(right, 0);
      pen.stroke();
    }

    // The rosette, on a clear round.
    const y = top + front * 0.5;
    pen.save();
    pen.translate(middle, y);
    pen.fillStyle = STOCK.paper;
    pen.beginPath();
    pen.arc(0, 0, 7.9, 0, 2 * Math.PI);
    pen.fill();
    rosette(pen);
    pen.restore();

    // A band across the lid.
    pen.lineWidth = 0.22;
    for (const line of [2.2, 3, 12.6, 13.4]) {
      pen.beginPath();
      pen.moveTo(2, line);
      pen.lineTo(width - 2, line);
      pen.stroke();
    }
    for (let i = 0; i < 5; i++) {
      pen.beginPath();
      const x = middle + (i - 2) * 3.5;
      pen.moveTo(x, 5);
      pen.lineTo(x + 1.6, 7.8);
      pen.lineTo(x, 10.6);
      pen.lineTo(x - 1.6, 7.8);
      pen.closePath();
      pen.stroke();
    }
  }, 20);
}
