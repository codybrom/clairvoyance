// A drawing for each skill, in a 100 by 100 box. Like the pillar symbols, they're
// made of plain outlines repeated inward, so the two sit together on a card.
const rect = (x: number, y: number, width: number, height: number) => `M${x} ${y}h${width}v${height}h${-width}Z`;
const circle = (x: number, y: number, r: number) => `M${x} ${y - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 ${-2 * r}Z`;
const point = (x: number, y: number, r: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(x + r * Math.cos(angle)).toFixed(2)} ${(y + r * Math.sin(angle)).toFixed(2)}`;
};
/** Part of a circle, clockwise. 0 degrees is to the right. */
const arc = (x: number, y: number, r: number, from: number, to: number) =>
  `M${point(x, y, r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(x, y, r, to)}`;

function spiral() {
  const points = Array.from({ length: 150 }, (_, i) => point(50, 50, 3 + i * 0.27, i * 9 - 90));
  return `M${points.join("L")}`;
}

/** A keyhole: a round top on a flared base. */
const keyhole = (r: number, flare: number, bottom: number) =>
  `${arc(50, 38, r, 120, 420)}L${50 + flare} ${bottom}H${50 - flare}Z`;
const triangle = (inset: number) => `M50 ${12 + inset * 2}L${92 - inset * 1.75} ${84 - inset}H${8 + inset * 1.75}Z`;
/** A triangle in pieces. */
function broken(inset: number, pieces: number) {
  const corners = [[50, 12 + inset * 2], [92 - inset * 1.75, 84 - inset], [8 + inset * 1.75, 84 - inset]];
  const share = pieces === 3 ? 0.68 : 0.42;
  return corners
    .flatMap(([x, y], side) => {
      const [toX, toY] = corners[(side + 1) % 3];
      const along = (t: number) => `${(x + (toX - x) * t).toFixed(2)} ${(y + (toY - y) * t).toFixed(2)}`;
      return Array.from({ length: pieces }, (_, i) => `M${along((i + (1 - share) / 2) / pieces)}L${along((i + (1 + share) / 2) / pieces)}`);
    })
    .join("");
}
const layer = (y: number) => `M50 ${y - 17}L88 ${y} 50 ${y + 17} 12 ${y}Z`;
/** What shows of a layer under another one. */
const under = (y: number) => `M12 ${y}L50 ${y + 17} 88 ${y}`;
const tag = (inset: number) =>
  `M${10 + inset * 1.45} 50L${34 + inset * 0.6} ${24 + inset}H${90 - inset}V${76 - inset}H${34 + inset * 0.6}Z`;
const bubble = (inset: number) =>
  `M${12 + inset} ${16 + inset}H${88 - inset}V${70 - inset}H${46 + inset * 0.4}L${30 + inset * 0.6} ${86 - inset * 1.9}V${70 - inset}H${12 + inset}Z`;
const flag = (inset: number) => {
  const [left, right, top, bottom] = [24 + inset, 86 - inset, 14 + inset, 58 - inset];
  const third = (right - left) / 3;
  const wave = (way: number) => `c${way * third} -9 ${way * 2 * third} 9 ${way * 3 * third} 0`;
  return `M${left} ${top}${wave(1)}V${bottom}${wave(-1)}Z`;
};

export const SKILL_ICONS: Record<string, string[]> = {
  // A small opening over a lot of depth.
  "deep-modules": ["M10 12H32M68 12H90", ...[0, 1, 2, 3].map((i) => `M${32 + i * 4.5} 12V${90 - i * 17}H${68 - i * 4.5}V12`)],
  // Two modules and the line between them.
  "module-boundaries": [
    ...[0, 7, 14].flatMap((i) => [rect(8 + i * 0.75, 22 + i, 32 - i * 1.5, 56 - i * 2), rect(60 + i * 0.75, 22 + i, 32 - i * 1.5, 56 - i * 2)]),
    "M50 8v9M50 23v9M50 38v9M50 53v9M50 68v9M50 83v9",
  ],
  // A keyhole you can't see much through.
  "information-hiding": [circle(50, 50, 43), keyhole(20, 21, 78), keyhole(13.5, 13, 71.5), keyhole(7, 5.5, 65)],
  // Everything heads down to the bottom.
  "pull-complexity-down": [...[10, 25, 40, 55].map((y, i) => `M${18 + i * 4} ${y}L50 ${y + 24 - i * 3} ${82 - i * 4} ${y}`), "M14 72V90H86V72"],
  // Half fits anything, half fits one thing.
  "general-vs-special": [
    "M50 6V94",
    ...[38, 28.5, 19, 9.5].map((r) => arc(45, 50, r, 90, 270)),
    ...[38, 28.5, 19, 9.5].map((r) => `M55 ${50 - r}H${55 + r}V${50 + r}H55`),
  ],
  // A warning coming apart until there's nothing to warn about.
  "error-design": [triangle(20), triangle(12), ...[3, -4].map((inset, i) => broken(inset, 3 + i * 2))],
  // Layers, each its own thing.
  "abstraction-quality": [layer(29), under(43), under(57), under(71)],
  "naming-obviousness": [tag(0), tag(7), circle(35, 50, 5), "M50 44H74M50 56H66"],
  "comments-docs": [bubble(0), bubble(6.5), "M28 35H72M28 43H72M28 51H56"],
  // A flag on the far peak, not the near one.
  "strategic-mindset": ["M58 38V8L76 15 58 22", "M6 88L58 38 94 88Z", "M21 88L58 52 84 88", "M36 88L58 66 74 88", "M50 88L58 79 65 88"],
  // The same idea, two ways.
  "design-it-twice": [34, 25, 16].flatMap((r) => [circle(36, 50, r - 4), circle(64, 50, r - 4)]),
  // Every change grows out of the last one.
  "code-evolution": [spiral()],
  // A way through, if you can see it.
  "complexity-recognition": [
    arc(50, 50, 43, -75, 255),
    arc(50, 50, 33.5, 105, 435),
    arc(50, 50, 24, 15, 345),
    arc(50, 50, 14.5, -165, 165),
    `M${point(50, 50, 43, -75)}L${point(50, 50, 33.5, -75)}M${point(50, 50, 33.5, 105)}L${point(50, 50, 24, 105)}M${point(50, 50, 24, 15)}L${point(50, 50, 14.5, 15)}`,
    circle(50, 50, 4),
  ],
  "red-flags": ["M24 8V92", flag(0), flag(6.5), flag(13)],
  "design-review": [circle(42, 42, 33), circle(42, 42, 25), circle(42, 42, 17), circle(42, 42, 9), "M63 69L84 90 90 84 69 63"],
  // Which way to go from here.
  diagnose: [circle(50, 50, 43), circle(50, 50, 36), "M50 7V14M50 86V93M7 50H14M86 50H93", "M70 30L57 57 30 70 43 43Z", "M43 43L57 57", circle(50, 50, 3)],
};
