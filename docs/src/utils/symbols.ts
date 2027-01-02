// The pillar symbols as drawn on the cards, in a 100 by 100 box.
// Each symbol is one outline repeated inward, like the lines of an engraving.
const star = (r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? r * 0.45 : r;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${i ? "L" : "M"}${(50 + radius * Math.cos(angle)).toFixed(2)} ${(52 + radius * Math.sin(angle)).toFixed(2)}`;
  }).join("") + "Z";
/** From the plus's middle to the end of an arm, and to the side of one. */
export const PLUS = { arm: 41, side: 14.5 };
const plus = (inset: number) => {
  const a = PLUS.arm - inset;
  const w = PLUS.side - inset;
  return `M${50 - w} ${50 - a}h${2 * w}v${a - w}h${a - w}v${2 * w}h${w - a}v${a - w}h${-2 * w}v${w - a}h${w - a}v${-2 * w}h${a - w}Z`;
};
const circle = (r: number) => `M50 ${50 - r}a${r} ${r} 0 1 0 0 ${2 * r}a${r} ${r} 0 1 0 0 ${-2 * r}Z`;
/** The diamond's width over its height. */
export const NARROW = 0.84;
const diamond = (r: number) => `M50 ${50 - r}L${50 + r * NARROW} 50 50 ${50 + r} ${50 - r * NARROW} 50Z`;
const wave = (y: number) => `M10 ${y}q10 -13 20 0t20 0 20 0 20 0`;

/** How much bigger each line gets than the one outside it when its card is lit, to open up the symbol. */
export const LIT_GROWTH = 0.035;

/** Each line's size (for the waves, its height; for the plus, its inset), outermost first. */
export const RADII = {
  Plus: [0, 4, 8, 12],
  Circle: [41, 31.5, 22, 12.5],
  Diamond: [44, 33.5, 23, 12.5],
  Waves: [24, 37, 50, 63, 76],
};

// Two heartbeats along the middle wave.
const beat = "h6l3 -4 3 4h3l2 4 3 -22 4 33 3 -15h3l3 -6 3 6h4";
const HEARTBEAT = `M10 50${beat}${beat}`;

// The construction lines behind the star: spokes, the lines between its points,
// the circle through its notches, and a mark where the lines cross.
const spot = (radius: number, turn: number) => {
  const angle = ((turn - 90) * Math.PI) / 180;
  return [50 + radius * Math.cos(angle), 52 + radius * Math.sin(angle)].map((n) => n.toFixed(2));
};
const ring = ([x, y]: string[], r: number) =>
  `M${x} ${Number(y) - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 ${-2 * r}Z`;
const FIFTHS = [0, 72, 144, 216, 288];
const BLUEPRINT = [
  FIFTHS.map((turn) => `M50 52L${spot(43, turn).join(" ")}`).join(""),
  FIFTHS.map((turn) => `M${spot(43, turn).join(" ")}L${spot(43, turn + 144).join(" ")}`).join(""),
  ring(["50", "52"], 43 * 0.45),
  [...FIFTHS.map((turn) => spot(43 * 0.382, turn + 36)), ["50", "52"]].map((at) => ring(at, 1.6)).join(""),
];

/** Lines that only show while a symbol plays, drawn after its own. */
export const HIDDEN_LINES: Record<string, string[]> = {
  Star: BLUEPRINT,
  // Loose pieces for the collage. symbolMotion gives them their shapes.
  Plus: Array(4).fill("M50 50h0"),
  // A stop at each corner, and the marker that visits them.
  Diamond: [...Array(4).fill(circle(2.2)), circle(3.6)],
  // The sweep being drawn, and the last one.
  Waves: [HEARTBEAT, HEARTBEAT],
};

export const SYMBOLS: Record<string, string[]> = {
  Star: [43, 33, 23, 13].map(star),
  Plus: RADII.Plus.map(plus),
  Circle: RADII.Circle.map(circle),
  Diamond: RADII.Diamond.map(diamond),
  Waves: RADII.Waves.map(wave),
};
