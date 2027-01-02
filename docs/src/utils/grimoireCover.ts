// What's pressed into the Grimoire's cover, as SVG paths in millimeters, so it
// can be drawn on the page or on a canvas. In the middle is a plant that's
// mostly roots: little to see, and a lot underneath.

export const BOARD = { width: 64, height: 88 };

const { PI, sin, cos, hypot } = Math;
const [W, H] = [BOARD.width, BOARD.height];
const [X, Y] = [W / 2, H / 2];
const f = (n: number) => n.toFixed(2);
const count = (n: number) => Array.from({ length: n }, (_, i) => i);

const rect = (inset: number) => `M${inset} ${inset}H${f(W - inset)}V${f(H - inset)}H${inset}Z`;
const circle = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0Z`;
const at = (x: number, y: number, r: number, angle: number) => `${f(x + r * cos(angle))} ${f(y + r * sin(angle))}`;

/** Short lines around a circle, from one angle to another, like the marks on a dial. */
function marks(x: number, y: number, inner: number, outer: number, n: number, from = 0, to = 2 * PI) {
  return count(n)
    .map((i) => from + ((i + 0.5) / n) * (to - from))
    .map((angle) => `M${at(x, y, inner, angle)}L${at(x, y, outer, angle)}`)
    .join("");
}

/** Beads around a circle. */
function beads(x: number, y: number, r: number, size: number, n: number, from = 0, to = 2 * PI) {
  return count(n)
    .map((i) => from + ((i + 0.5) / n) * (to - from))
    .map((angle) => circle(x + r * cos(angle), y + r * sin(angle), size))
    .join("");
}

/** Two strands twisted together, with a bead in each gap. */
function braid(from: [number, number], to: [number, number], twists: number) {
  const length = hypot(to[0] - from[0], to[1] - from[1]);
  const [ux, uy] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  const point = (t: number, out: number) => `${f(from[0] + ux * t * length - uy * out)} ${f(from[1] + uy * t * length + ux * out)}`;
  const strand = (way: number) => `M${count(twists * 8 + 1).map((i) => point(i / (twists * 8), way * 1.5 * sin((i / 8) * PI))).join("L")}`;
  const between = count(twists).map((i) => {
    const [x, y] = point((i + 0.5) / twists, 0).split(" ").map(Number);
    return circle(x, y, 0.35);
  });
  return strand(1) + strand(-1) + between.join("");
}

function roots(x: number, y: number, angle: number, length: number, depth: number): string {
  const bend = depth % 2 ? 0.22 : -0.22;
  const [ex, ey] = [x + cos(angle) * length, y + sin(angle) * length];
  const path = `M${f(x)} ${f(y)}Q${at(x, y, length * 0.55, angle + bend)} ${f(ex)} ${f(ey)}`;
  if (depth === 0) return path;
  return path + [-0.45, 0.36].map((turn) => roots(ex, ey, angle + turn, length * 0.72, depth - 1)).join("");
}

const leaf = (x: number, y: number, angle: number, length: number) =>
  `M${f(x)} ${f(y)}Q${at(x, y, length * 0.6, angle + 0.55)} ${at(x, y, length, angle)}Q${at(x, y, length * 0.6, angle - 0.55)} ${f(x)} ${f(y)}M${f(x)} ${f(y)}L${at(x, y, length * 0.75, angle)}`;

const GROUND = 35;
/** A quarter of a dial in each corner of the panel. */
const corners = [[9, 9, 0], [W - 9, 9, PI / 2], [W - 9, H - 9, PI], [9, H - 9, PI * 1.5]]
  .map(([x, y, turn]) => {
    const arc = (r: number) => `M${at(x, y, r, turn)}A${r} ${r} 0 0 1 ${at(x, y, r, turn + PI / 2)}`;
    return arc(2.4) + arc(3.2) + arc(7) + arc(9.4) + marks(x, y, 3.2, 7, 7, turn, turn + PI / 2) + beads(x, y, 8.2, 0.55, 6, turn, turn + PI / 2) + marks(x, y, 9.4, 10.6, 15, turn, turn + PI / 2);
  })
  .join("");

/** Thin lines. */
const FINE = [
  rect(2.4),
  rect(8.3),
  circle(X, Y, 18.6),
  circle(X, Y, 24.4),
  beads(X, Y, 22.9, 0.6, 36),
  marks(X, Y, 24.4, 25.6, 72),
  count(72).map((i) => `M${at(X, Y, 19.2, (i / 72) * 2 * PI)}L${at(X, Y, 20.8, ((i + 0.5) / 72) * 2 * PI)}`).join(""),
  [-1.25, -0.8, -0.38, 0, 0.38, 0.8, 1.25].map((turn) => roots(X, GROUND + 1, PI / 2 + turn, 9 - Math.abs(turn) * 2.5, 3)).join(""),
  `M${X - 13} ${GROUND + 1.4}Q${X - 6} ${GROUND + 0.4} ${X} ${GROUND + 1}T${X + 13} ${GROUND + 1}`,
  [-1.2, -0.6, 0, 0.6, 1.2].map((turn) => leaf(X, GROUND - 2.4, -PI / 2 + turn, 6)).join(""),
  braid([8.3, 5.35], [W - 8.3, 5.35], 14),
  braid([8.3, H - 5.35], [W - 8.3, H - 5.35], 14),
  braid([5.35, 8.3], [5.35, H - 8.3], 21),
  braid([W - 5.35, 8.3], [W - 5.35, H - 8.3], 21),
  corners,
  [13.6, H - 13.6].map((y) => circle(X, y, 1.1) + circle(X, y, 2.1) + marks(X, y, 2.1, 3.4, 12) + beads(X, y, 4.2, 0.3, 12)).join(""),
].join("");
/** Deeper ones. */
const DEEP = [rect(3.1), rect(7.6), circle(X, Y, 21.4), `M${X} ${GROUND + 1}V${GROUND - 3}`].join("");

export const COVER = { fine: FINE, deep: DEEP };
