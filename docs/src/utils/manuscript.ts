// The pages inside the Grimoire: notes on software design, as the Voynich
// manuscript would have kept them. The diagrams are about ideas from the book,
// drawn from scratch rather than after its figures, and the writing (and the code)
// is in a language nobody can read. Sizes are in millimeters. Everything is
// seeded, so a page looks the same every time.

export const PAGE = { width: 60, height: 84 };

const INK = "oklch(0.42 0.06 55)";
const FADED = "oklch(0.58 0.055 60)";
const VELLUM = "oklch(0.91 0.032 84)";
// Paint, thinned with water and not kept inside the lines.
const BLUE = "0.5 0.09 240";
const GREEN = "0.58 0.07 145";
const OCHRE = "0.72 0.1 78";
const RUST = "0.55 0.11 40";

const { PI, sin, cos, hypot, max, min } = Math;
type Point = [number, number];
type Style = { weight?: number; color?: string; paint?: string; closed?: boolean; bare?: boolean };

const around = (x: number, y: number, r: number, angle: number): Point => [x + r * cos(angle), y + r * sin(angle)];
const count = (n: number) => Array.from({ length: n }, (_, i) => i);

/** The same numbers every time for the same seed. */
export function numbers(seed: number) {
  let last = seed;
  return (below: number) => {
    last = (last * 16807) % 2147483647;
    return Math.floor((last / 2147483647) * below);
  };
}

/** Those, as fractions between any two others. */
export function numbersBetween(seed: number) {
  const pick = numbers(seed);
  return (from: number, to: number) => from + (pick(10000) / 10000) * (to - from);
}

// An alphabet that isn't one: how wide each letter is, and the strokes it's made
// of. Small letters are 1 tall, and y = 0 is the line they sit on.
type Letter = [number, Point[][]];
const C: Point[] = [[0.65, -0.9], [0.3, -1], [0.05, -0.5], [0.3, 0], [0.65, -0.1]];
const moved = (path: Point[], by: number) => path.map(([x, y]): Point => [x + by, y]);
const LETTER = {
  o: [0.8, [[[0.1, -0.5], [0.35, -1], [0.7, -0.8], [0.65, -0.15], [0.3, 0], [0.08, -0.5]]]],
  a: [1, [[[0.7, -0.9], [0.35, -1], [0.05, -0.5], [0.35, 0], [0.68, -0.5]], [[0.72, -0.95], [0.72, -0.1], [1, 0]]]],
  c: [0.68, [C]],
  bench: [1.5, [C, [[0.3, -1], [0.9, -1.1], [1.35, -0.95]], moved(C, 0.75)]],
  capped: [1.5, [C, [[0.3, -1], [0.9, -1.1], [1.35, -0.95]], moved(C, 0.75), [[0.75, -1.1], [0.6, -1.7], [1.1, -1.8]]]],
  four: [0.8, [[[0.6, 0.9], [0.62, -0.2], [0.6, -1.05], [0.3, -0.6], [0, -0.25], [0.75, -0.25]]]],
  eight: [0.75, [[[0.55, -1.5], [0.15, -1.4], [0.55, -0.7], [0.55, -0.1], [0.2, 0], [0.1, -0.5], [0.6, -1.1], [0.55, -1.5]]]],
  r: [0.75, [[[0.1, -1], [0.15, 0]], [[0.12, -0.85], [0.45, -1.5], [0.8, -1.3]]]],
  minims: [1.7, [[[0.05, -1], [0.1, -0.1], [0.35, 0]], [[0.45, -1], [0.5, -0.1], [0.75, 0]], [[0.85, -1], [0.9, -0.05], [1.45, -0.3], [1.6, -1.5], [1.1, -1.7]]]],
  nine: [0.8, [[[0.65, -0.75], [0.35, -1], [0.05, -0.7], [0.35, -0.4], [0.68, -0.8], [0.65, 0], [0.35, 0.65], [-0.1, 0.5]]]],
  tall: [1.15, [[[0.15, 0], [0.17, -1.2], [0.12, -2.3]], [[0.15, -1.3], [0.75, -1.5], [1.1, -2.1], [0.8, -2.4], [0.68, -1.7], [0.72, 0]]]],
  arched: [1.3, [[[0.25, 0], [0.28, -1.7], [0.05, -2.4], [-0.15, -1.9], [0.35, -1.55], [0.95, -1.65], [1.3, -2.1], [1, -2.4], [0.8, -1.8], [0.85, 0]]]],
} satisfies Record<string, Letter>;
type Name = keyof typeof LETTER;
/** The only marks that mean what they usually do. */
const MARKS: Record<string, Letter> = {
  "(": [0.6, [[[0.5, -1.7], [0.15, -1.1], [0.15, -0.3], [0.5, 0.4]]]],
  ")": [0.6, [[[0.1, -1.7], [0.45, -1.1], [0.45, -0.3], [0.1, 0.4]]]],
  "{": [0.8, [[[0.7, -1.8], [0.35, -1.7], [0.4, -0.9], [0.05, -0.65], [0.4, -0.4], [0.35, 0.4], [0.7, 0.5]]]],
  "}": [0.8, [[[0.05, -1.8], [0.4, -1.7], [0.35, -0.9], [0.7, -0.65], [0.35, -0.4], [0.4, 0.4], [0.05, 0.5]]]],
  ";": [0.4, [[[0.2, -0.85], [0.24, -0.75]], [[0.22, -0.1], [0.2, 0.15], [0.05, 0.4]]]],
  ",": [0.4, [[[0.22, -0.1], [0.2, 0.15], [0.05, 0.4]]]],
  ".": [0.35, [[[0.15, -0.1], [0.2, 0]]]],
  "=": [1, [[[0.1, -0.8], [0.9, -0.85]], [[0.1, -0.35], [0.9, -0.4]]]],
  "/": [0.6, [[[0.6, -1.7], [0.3, -0.7], [0.05, 0.3]]]],
};
/** What a word starts with, what goes in the middle, and how it ends. */
const WORDS: Name[][][] = [
  [["four", "o"], ["o"], ["eight"], [], ["bench"], ["capped"], ["c"]],
  [["tall"], ["arched"], ["bench"], ["tall", "bench"], ["eight"], ["c", "c"], ["r"], []],
  [["c", "nine"], ["a", "minims"], ["o", "r"], ["a", "r"], ["eight", "nine"], ["c", "c", "nine"], ["o"], ["a", "minims"], ["nine"]],
];

/** Draws with an unsteady hand, by candlelight. */
class Hand {
  private readonly pick: (below: number) => number;
  constructor(
    readonly pen: CanvasRenderingContext2D,
    seed: number,
  ) {
    this.pick = numbers(seed * 7919 + 3);
  }

  /** Somewhere from `from` to `to`. */
  between(from: number, to: number) {
    return from + (this.pick(10000) / 10000) * (to - from);
  }

  private trace(at: Point[], closed = false) {
    const { pen } = this;
    const halfway = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    pen.moveTo(...(closed ? halfway(at[0], at[1]) : at[0]));
    for (let i = 1; i < at.length - 1; i++) {
      const last = !closed && i === at.length - 2;
      pen.quadraticCurveTo(...at[i], ...(last ? at[i + 1] : halfway(at[i], at[i + 1])));
    }
    if (at.length === 2) pen.lineTo(...at[1]);
  }

  /** A smooth curve through some points. Closed shapes cover what's under them unless they're `bare`. */
  curve(points: Point[], { weight = 0.18, color = INK, paint, closed = false, bare = false }: Style = {}) {
    const { pen } = this;
    const at = points.map(([x, y]): Point => [x + this.between(-0.16, 0.16), y + this.between(-0.16, 0.16)]);
    if (closed) at.push(at[0], at[1]);
    pen.beginPath();
    this.trace(at, closed);
    if (closed && !bare) {
      pen.fillStyle = VELLUM;
      pen.fill();
    }
    if (weight) {
      pen.strokeStyle = color;
      pen.lineWidth = weight * this.between(0.7, 1.3);
      pen.stroke();
    }
    if (!paint) return;
    // Two uneven coats, a little off from the drawing.
    for (const strength of [0.42, 0.3]) {
      pen.beginPath();
      this.trace(at.map(([x, y]): Point => [x + this.between(-0.3, 0.35), y + this.between(-0.25, 0.35)]), closed);
      pen.fillStyle = `oklch(${paint} / ${strength * this.between(0.75, 1.25)})`;
      pen.fill();
    }
  }

  line(a: Point, b: Point, style: Style = {}) {
    this.curve([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], style);
  }

  circle(x: number, y: number, r: number, style: Style = {}) {
    const sides = max(7, Math.ceil(r * 2));
    this.curve(count(sides).map((i) => around(x, y, r, (i / sides) * 2 * PI)), { ...style, closed: true });
  }

  dot(x: number, y: number, r: number, color = INK) {
    this.pen.fillStyle = color;
    this.pen.beginPath();
    this.pen.arc(x, y, r, 0, 2 * PI);
    this.pen.fill();
  }

  /** A root, stem or pipe, changing width along its way. */
  limb(path: Point[], from: number, to: number, { paint, ...style }: Style = {}) {
    const side = (way: number) =>
      path.map(([x, y], i): Point => {
        const [a, b] = [path[max(0, i - 1)], path[min(path.length - 1, i + 1)]];
        const length = hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const half = ((from + (to - from) * (i / (path.length - 1))) / 2) * way;
        return [x - ((b[1] - a[1]) / length) * half, y + ((b[0] - a[0]) / length) * half];
      });
    this.curve([...side(1), ...side(-1).reverse()], { closed: true, weight: 0, paint });
    this.curve(side(1), style);
    this.curve(side(-1), style);
  }

  /** Rings of dots. */
  stipple(x: number, y: number, from: number, to: number, color = FADED, gap = 1.1) {
    for (let r = from; r <= to; r += gap) {
      const dots = max(1, Math.round((2 * PI * r) / gap));
      for (const i of count(dots)) this.dot(...around(x, y, r + this.between(-0.12, 0.12), ((i + this.between(-0.2, 0.2)) / dots) * 2 * PI), this.between(0.11, 0.22), color);
    }
  }

  /** Adds a word, or a mark, to the path being drawn, and returns how long it is. */
  private word(unit: number, put: (along: number, up: number) => Point, mark?: Letter): number {
    const letters: Letter[] = mark ? [mark] : WORDS.flatMap((choices) => choices[this.pick(choices.length)]).map((name) => LETTER[name]);
    let along = 0;
    for (const [wide, strokes] of letters) {
      const grow = unit * this.between(0.9, 1.1);
      for (const stroke of strokes) this.trace(stroke.map(([x, y]) => put(along + (x - y * 0.06) * grow, -y * grow)));
      along += wide * grow * 1.08;
    }
    return along;
  }

  private ink(size: number, color: string) {
    this.pen.strokeStyle = color;
    this.pen.lineWidth = size * 0.088;
    this.pen.stroke();
  }

  /** Writes words until it runs out of room. `put` says where a spot on the line goes on the page. */
  private words(length: number, size: number, color: string, put: (along: number, up: number) => Point) {
    const unit = size * 0.5;
    this.pen.beginPath();
    for (let along = 0; along < length - size * 1.6; along += unit * 1.05) along += this.word(unit, (x, up) => put(along + x, up));
    this.ink(size, color);
  }

  /**
   * Code. Each line is a pattern, like "  w(w, w) {", where every w is a word and
   * the rest is as is. Lines starting with // are comments, and with ! are trouble.
   */
  code(x: number, y: number, lines: string[], size = 1.7) {
    const unit = size * 0.5;
    for (const [row, line] of lines.entries()) {
      const base = y + unit + row * size * 1.6;
      const pattern = line.replace("!", " ");
      let at = x;
      this.pen.beginPath();
      for (const mark of pattern) {
        if (mark === " ") at += unit * 1.15;
        else at += this.word(unit, (along, up) => [at + along, base - up], MARKS[mark]);
      }
      this.ink(size, line.includes("!") ? `oklch(${RUST})` : line.includes("//") ? `oklch(${BLUE})` : INK);
    }
  }

  /** Lines of writing, with a ragged right edge. */
  text(x: number, y: number, width: number, rows: number, { size = 1.7, color = INK }: { size?: number; color?: string } = {}) {
    for (const row of count(rows)) {
      const length = width * (row === rows - 1 && rows > 1 ? this.between(0.35, 0.7) : this.between(0.92, 1.02));
      const base = y + size * 0.5 + row * size * 1.6;
      const slope = this.between(-0.008, 0.008);
      this.words(length, size, color, (along, up) => [x + along, base + sin((x + along) * 0.17 + row * 0.6) * 0.16 + along * slope - up]);
    }
  }

  /** Writing that goes around a circle. */
  ring(x: number, y: number, r: number, size = 1.5, color = INK) {
    const start = this.between(0, 2 * PI);
    this.words(2 * PI * r - size, size, color, (along, up) => around(x, y, r + up, start + along / r));
  }

  /** The name of something. */
  label(x: number, y: number, width = 6) {
    this.text(x, y, width, 1, { size: 1.5 });
  }

  /** Straight sides, more or less, and sharp corners. */
  polygon(corners: Point[], { paint, weight = 0.24, color = INK, bare = false }: Style = {}) {
    const { pen } = this;
    const sway = (by: number) => this.between(-by, by);
    const loose = corners.map(([x, y]): Point => [x + sway(0.2), y + sway(0.2)]);
    const outline = (shift: number) => {
      pen.beginPath();
      for (const [i, [x, y]] of loose.entries()) {
        const [nx, ny] = loose[(i + 1) % loose.length];
        const slack = min(0.3, hypot(nx - x, ny - y) * 0.03);
        if (!i) pen.moveTo(x + shift, y + shift);
        pen.quadraticCurveTo((x + nx) / 2 + sway(slack) + shift, (y + ny) / 2 + sway(slack) + shift, nx + shift, ny + shift);
      }
      pen.closePath();
    };
    outline(0);
    if (!bare) {
      pen.fillStyle = VELLUM;
      pen.fill();
    }
    pen.strokeStyle = color;
    pen.lineWidth = weight;
    pen.stroke();
    if (!paint) return;
    for (const strength of [0.42, 0.3]) {
      outline(this.between(-0.1, 0.3));
      pen.fillStyle = `oklch(${paint} / ${strength * this.between(0.75, 1.25)})`;
      pen.fill();
    }
  }

  box(x: number, y: number, width: number, height: number, style: Style = {}) {
    this.polygon([[x, y], [x + width, y], [x + width, y + height], [x, y + height]], style);
  }

  /** The edge of something where it meets the rest of the world: a strip of cells along its top. */
  rim(x: number, y: number, width: number, cells: number, paints: (string | undefined)[] = [undefined], height = 1.6) {
    const wide = width / cells;
    for (const i of count(cells)) this.box(x + i * wide, y - height, wide, height, { weight: 0.14, paint: paints[i % paints.length] });
  }

  /** A wheel cut into slices. */
  slices(x: number, y: number, r: number, n: number, paints: (string | undefined)[]) {
    for (const i of count(n)) {
      const [from, to] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI];
      this.polygon([[x, y], around(x, y, r, from), around(x, y, r * 1.04, (from + to) / 2), around(x, y, r, to)], { weight: 0.14, paint: paints[i % paints.length] });
    }
  }

  /** The secret. */
  key(x: number, y: number) {
    const color = `oklch(${RUST})`;
    this.circle(x - 3, y, 2.1, { paint: OCHRE, weight: 0.3 });
    this.circle(x - 3, y, 0.9, { weight: 0.22 });
    this.box(x - 0.9, y - 0.45, 6, 0.9, { paint: OCHRE });
    for (const dx of [2.6, 4.1]) this.box(x + dx, y + 0.45, 0.9, 1.6, { paint: OCHRE });
    this.dot(x - 3, y, 0.3, color);
  }

  /** One very big letter. */
  initial(x: number, y: number, size: number, name: Name) {
    this.pen.beginPath();
    this.word(size * 0.5, (along, up) => [x + along, y - up], LETTER[name]);
    this.ink(size, INK);
  }

  arrow(path: Point[], { color = INK, weight = 0.24 }: Style = {}) {
    this.curve(path.length === 2 ? [path[0], [(path[0][0] + path[1][0]) / 2, (path[0][1] + path[1][1]) / 2], path[1]] : path, { color, weight });
    const [[ax, ay], [bx, by]] = path.slice(-2);
    const angle = Math.atan2(by - ay, bx - ax);
    for (const way of [-1, 1]) this.line([bx, by], around(bx, by, 1.7, angle + PI + way * 0.45), { color, weight });
  }

  cross(x: number, y: number, r = 1.1) {
    for (const way of [-1, 1]) this.line([x - r, y - r * way], [x + r, y + r * way], { color: `oklch(${RUST})`, weight: 0.42 });
  }

  /** Two marks and the distance between them. */
  measure(a: Point, b: Point) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + PI / 2;
    const color = `oklch(${RUST})`;
    this.line(a, b, { weight: 0.16, color });
    for (const end of [a, b]) this.line(around(...end, 1, angle), around(...end, -1, angle), { weight: 0.2, color });
  }

  /** A module: a wheel with its own pattern, so it can be recognized on another page. */
  module(x: number, y: number, r: number, kind: number) {
    const paint = [BLUE, OCHRE, GREEN, RUST][kind % 4];
    this.circle(x, y, r * 1.22, { weight: 0.26 });
    for (const i of count(Math.round(r * 7))) {
      const turn = (i / Math.round(r * 7)) * 2 * PI;
      this.line(around(x, y, r * 1.04, turn), around(x, y, r * 1.2, turn), { weight: 0.13 });
    }
    this.circle(x, y, r);
    if (kind % 3 === 0) {
      this.slices(x, y, r * 0.8, 8, [paint, undefined]);
      this.circle(x, y, r * 0.2);
    } else if (kind % 3 === 1) {
      this.circle(x, y, r * 0.74, { paint });
      this.stipple(x, y, 0.2, r * 0.55, INK, 0.8);
    } else {
      const cell = r * 0.5;
      for (const i of count(4)) this.box(x + ((i % 2) - 1) * cell, y + (i > 1 ? 0 : -cell), cell, cell, { weight: 0.16, paint: i % 3 ? undefined : paint });
    }
  }
}

/** A deep module has a small way in and a lot going on inside. A shallow one is all handles. */
function depth(hand: Hand) {
  hand.text(5, 5, 50, 2, { size: 1.9 });
  // One handle, and everything it takes care of.
  hand.box(9, 19, 22, 45, { weight: 0.34 });
  hand.box(9, 19, 22, 3, { paint: BLUE });
  hand.rim(9, 19, 22, 11, [undefined, BLUE]);
  hand.arrow([[20, 10.5], [20, 16.8]], { weight: 0.36 });
  hand.module(20, 30, 4.6, 0);
  hand.module(14.6, 42, 3, 1);
  hand.module(25, 42.6, 3, 2);
  hand.box(12, 51, 6.5, 4.6, { paint: OCHRE });
  hand.box(21.6, 51, 6.5, 4.6, { paint: GREEN });
  hand.box(13.5, 59, 13, 3, { paint: RUST });
  hand.arrow([[18, 35.6], [15.8, 38]]);
  hand.arrow([[22, 35.6], [24, 38.4]]);
  hand.arrow([[14.8, 46.2], [15.2, 50.4]]);
  hand.arrow([[25, 46.8], [25, 50.4]]);
  hand.arrow([[15.6, 56], [17, 58.6]]);
  hand.arrow([[24.8, 56], [23.4, 58.6]]);
  hand.measure([5.5, 19], [5.5, 64]);
  // A row of handles, and nothing much behind them.
  hand.box(35, 19, 21, 7.5, { weight: 0.34 });
  hand.box(35, 19, 21, 5, { paint: BLUE });
  hand.rim(35, 19, 21, 11, [undefined, BLUE]);
  for (const i of count(6)) hand.arrow([[36.8 + i * 3.5, 12.4], [36.8 + i * 3.5, 16.8]], { weight: 0.22 });
  hand.measure([33.4, 19], [33.4, 26.5]);
  hand.text(35, 31, 21, 11, { size: 1.8 });
  hand.code(35, 64.5, ["w(w);"], 1.9);
  hand.text(5, 69.5, 50, 4, { size: 1.8 });
}

/** Every layer should turn what it's given into something else. One pipe just passes it along. */
function layers(hand: Hand) {
  const rows: [number, string][] = [[14, BLUE], [27, OCHRE], [40, GREEN], [53, RUST]];
  hand.text(5, 4.5, 24, 2, { size: 1.8 });
  for (const [i, [y, paint]] of rows.entries()) {
    hand.box(8, y, 35, 9.4, { weight: 0.3 });
    hand.rim(8, y, 35, 17, [paint, undefined], 1.3);
    const middle = y + 4.9;
    // Wheels, then beads, then boxes, then dots.
    if (i === 0) for (const n of count(4)) hand.slices(18 + n * 6, middle, 2.6, 6, [paint, undefined]);
    if (i === 1) for (const n of count(6)) hand.circle(17 + n * 4, middle + sin(n * 2) * 0.8, 1.5, { paint: n % 2 ? undefined : paint });
    if (i === 2) for (const n of count(4)) hand.box(16.4 + n * 5.6, middle - 1.8, 4, 3.6, { paint: n % 2 ? undefined : paint });
    if (i === 3) for (const n of count(4)) hand.stipple(18 + n * 6, middle, 0.3, 2.2, INK, 0.75);
    hand.arrow([[11.8, i ? y - 3.4 : 9.6], [12, y + 2.6]], { weight: 0.36 });
    hand.text(46, y + 1.2, 11, 3, { size: 1.5 });
  }
  hand.limb([[39.8, 11], [40, 25], [39.7, 44], [40, 60]], 2, 2, { paint: RUST });
  hand.cross(40, 9, 1.3);
  hand.text(5, 67.5, 50, 5, { size: 1.8 });
}

/** The same nine modules on both of these pages. Here, they depend on each other every which way. */
function tangled(hand: Hand) {
  hand.text(5, 4.5, 50, 2, { size: 1.9 });
  const at: Point[] = [[11, 19], [31, 15.5], [49, 22], [19, 33], [39, 34], [9, 48], [28, 49], [50, 47], [40, 60]];
  const links = [[0, 4], [0, 6], [1, 3], [1, 7], [1, 5], [2, 3], [2, 6], [2, 8], [3, 7], [3, 8], [4, 5], [4, 1], [5, 8], [5, 2], [6, 1], [6, 7], [7, 0], [8, 0], [8, 4]];
  for (const [i, [from, to]] of links.entries()) {
    const [a, b] = [at[from], at[to]];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const bow = (i % 2 ? 1 : -1) * (2.5 + (i % 3) * 1.8);
    const middle = around((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, bow, angle + PI / 2);
    hand.arrow([around(...a, 4.6, angle), middle, around(...b, 5, angle + PI)], { color: i % 3 ? INK : `oklch(${RUST})`, weight: 0.22 });
  }
  for (const [i, [x, y]] of at.entries()) hand.module(x, y, 3.4, i);
  hand.text(5, 59, 24, 3, { size: 1.6 });
  hand.text(5, 69, 50, 4, { size: 1.8 });
}

/** And here, they only depend on each other one way, from the top down. */
function untangled(hand: Hand) {
  hand.text(5, 4.5, 50, 2, { size: 1.9 });
  const at: Point[] = [[30, 17], [14, 33], [30, 33], [46, 33], [8, 50], [20, 50], [30, 50], [40, 50], [52, 50]];
  const order = [4, 0, 8, 2, 5, 1, 3, 7, 6];
  for (const [from, to] of [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [3, 7], [3, 8]]) {
    const [a, b] = [at[from], at[to]];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    hand.arrow([around(...a, from ? 4.8 : 5.6, angle), around(...b, 5.1, angle + PI)], { weight: 0.28 });
  }
  for (const [i, [x, y]] of at.entries()) hand.module(x, y, i ? 3.5 : 4.3, order[i]);
  hand.text(5, 61, 50, 7, { size: 1.8 });
}

/** One secret kept in two places, so they have to change together. Then kept in one. */
function leak(hand: Hand) {
  hand.text(5, 4.5, 50, 2, { size: 1.9 });
  for (const x of [6, 37]) {
    hand.box(x, 14, 17, 19, { weight: 0.3 });
    hand.rim(x, 14, 17, 9, [GREEN, undefined]);
    hand.key(x + 7.5, 19.6);
    hand.code(x + 2, 26.6, ["w w;", " w;"], 1.6);
  }
  for (const i of count(8)) hand.line([20.4 + i * 2.5, 20 + sin(i * 1.3) * 0.5], [21.8 + i * 2.5, 20 + sin(i * 1.3 + 0.6) * 0.5], { weight: 0.36, color: `oklch(${RUST})` });
  hand.cross(30, 15.6, 1.3);
  hand.text(25, 24, 10, 4, { size: 1.4 });
  hand.line([6, 38], [54, 38], { weight: 0.14, color: FADED });
  hand.box(18, 44, 24, 17, { weight: 0.34 });
  hand.rim(18, 44, 24, 13, [GREEN, undefined]);
  hand.key(29, 52.5);
  for (const [x, way] of [[7, 1], [53, -1]]) {
    hand.box(x - 3.6, 49.5, 7.2, 6, { paint: OCHRE });
    hand.arrow([[x + way * 4.4, 52.5], [x + way * 10.2, 52.5]], { weight: 0.3 });
  }
  hand.text(5, 66.5, 50, 5, { size: 1.8 });
}

/** Two ways to spend the same time. One goes up fast and needs patching. The other starts slow. */
function investment(hand: Hand) {
  hand.text(5, 4.5, 50, 2, { size: 1.9 });
  const [x, y] = [9, 59];
  hand.arrow([[x, y], [x, 12]], { weight: 0.34 });
  hand.arrow([[x, y], [56, y]], { weight: 0.34 });
  for (const i of count(8)) hand.line([x + 5.4 * (i + 1), y - 0.7], [x + 5.4 * (i + 1), y + 0.7], { weight: 0.2 });
  // Brick by brick. The taller the quick one gets, the more of it is patches.
  const stack = (left: number, height: number, paint: string, patched = 0) => {
    for (const i of count(Math.round(height))) {
      const patch = i % 3 === 1 && i < patched;
      hand.box(left + (patched ? hand.between(-0.45, 0.45) : 0), y - 0.3 - (i + 1) * 2, 2.1, 2, { paint: patch ? RUST : paint, weight: 0.15 });
    }
  };
  const [quick, steady] = [[4, 6.4, 8, 9, 9.4, 9.4, 9, 8], [1.4, 2.6, 4.2, 6.4, 9, 12, 15.4, 19]];
  for (const i of count(8)) {
    const left = x + 1.2 + i * 5.4;
    stack(left, quick[i], OCHRE, 1 + i * 1.4);
    stack(left + 2.3, steady[i], GREEN);
  }
  const over = (heights: number[], dx: number) => heights.map((height, i): Point => [x + 1.2 + i * 5.4 + dx, y - 2.6 - height * 2]);
  hand.curve(over(quick, 1), { weight: 0.3, color: `oklch(${RUST})` });
  hand.arrow(over(steady, 3.4), { weight: 0.34 });
  hand.text(13, 16, 18, 4, { size: 1.6 });
  hand.text(5, 65, 50, 6, { size: 1.8 });
}

/** Code that handles every way it could go wrong, and code where it can't. */
function errors(hand: Hand) {
  hand.code(6, 5, [
    "// w w w",
    "w w(w, w) {",
    "  w = w(w);",
    "  w (w) {",
    "!    w (w) {",
    "!      w w;",
    "!    } w {",
    "!      w(w, w);",
    "!    }",
    "  }",
    "  w = w.w(w);",
    "  w (w = w) {",
    "!    w w(w);",
    "  }",
    "}",
  ], 1.9);
  hand.curve([[43, 17], [46, 17.4], [46, 23.6], [48, 24.6], [46, 25.6], [46, 31.6], [43, 32]], { weight: 0.3, color: `oklch(${RUST})` });
  hand.text(49, 22, 8, 4, { size: 1.4 });
  hand.arrow([[30, 51], [29.6, 53], [30, 56]], { weight: 0.4 });
  hand.box(8, 58.5, 44, 17.5, { weight: 0.3, bare: true });
  hand.rim(8, 58.5, 44, 23, [BLUE, undefined, OCHRE, undefined]);
  hand.code(12, 61, ["// w w w", "w w(w) {", "  w w.w(w);", "}"], 2.2);
}

/** The path through it: a dead end at every step, and then no steps to trip on. */
function paths(hand: Hand) {
  hand.text(5, 4.5, 50, 2, { size: 1.9 });
  const stops = [9, 23, 37, 51];
  hand.limb([[3, 23], [17, 22.6], [33, 23.3], [57, 23]], 2.6, 2.6, { paint: BLUE });
  for (const [i, x] of stops.entries()) {
    for (const way of i % 2 ? [1, -1] : [1]) {
      const reach = way > 0 ? 11 + (i % 2) * 3 : 6.5;
      hand.limb([[x, 23 + way], [x + 1.4, 23 + way * reach * 0.45], [x - 0.6, 23 + way * reach * 0.75], [x, 23 + way * reach]], 1.5, 1.1, { paint: RUST });
      hand.cross(x, 23 + way * (reach + 2), 1.3);
    }
    hand.module(x, 23, 2.8, i);
  }
  hand.text(5, 42.6, 50, 1, { size: 1.6 });
  hand.limb([[3, 52], [17, 51.7], [33, 52.3], [55, 52]], 5, 5, { paint: BLUE });
  hand.arrow([[52, 52], [57.5, 52]], { weight: 0.4 });
  for (const x of [14, 30, 46]) hand.module(x, 52, 3.6, x === 14 ? 0 : x === 30 ? 2 : 1);
  hand.text(5, 62, 50, 7, { size: 1.8 });
}

/** The same question, answered two different ways before choosing. */
function twice(hand: Hand) {
  hand.text(5, 4.5, 50, 2, { size: 1.9 });
  hand.box(26.8, 11.6, 6.4, 5.6, { paint: RUST });
  hand.initial(28.2, 15.6, 3.2, "bench");
  hand.arrow([[26.6, 16.6], [20, 18.6], [16, 22]], { weight: 0.3 });
  hand.arrow([[33.4, 16.6], [40, 18.6], [44, 22]], { weight: 0.3 });
  for (const x of [4, 32]) hand.box(x, 24, 24, 30, { weight: 0.3 });
  hand.rim(4, 24, 24, 13, [BLUE, undefined]);
  hand.rim(32, 24, 24, 13, [GREEN, undefined]);
  // One big thing that does it all.
  hand.module(16, 36, 7, 0);
  for (const [x, y] of [[7.4, 49], [16, 50], [24.6, 49]]) {
    hand.box(x - 2, y - 1.6, 4, 3.2, { paint: BLUE });
    hand.arrow([[16 + (x - 16) * 0.6, 45], [x, y - 2.2]]);
  }
  // Or a few, in a line.
  for (const i of count(3)) {
    hand.module(38 + (i % 2) * 11, 30.5 + i * 8.8, 3, i + 4);
    if (i) hand.arrow([[38 + ((i + 1) % 2) * 11 + (i % 2 ? 3.4 : -3.4), 30.5 + (i - 1) * 8.8 + 2], [38 + (i % 2) * 11 + (i % 2 ? -3.4 : 3.4), 30.5 + i * 8.8 - 2]]);
  }
  // Keeping score.
  for (const row of count(4)) {
    const y = 59.5 + row * 3;
    hand.text(22.5, y - 0.7, 15, 1, { size: 1.5 });
    for (const [x, marks] of [[7, [4, 2, 5, 1][row]], [41, [2, 4, 3, 5][row]]]) {
      for (const i of count(marks)) hand.line([x + i * 2, y + 0.9], [x + 0.5 + i * 2, y - 0.9], { weight: 0.3, color: `oklch(${x < 30 ? BLUE : GREEN})` });
    }
  }
  hand.curve([[38.6, 57.4], [47, 56.6], [54, 58], [54.6, 64], [53, 70.4], [44, 71], [38.4, 69.6], [37.8, 62], [39.6, 56.8]], { weight: 0.36, color: `oklch(${RUST})` });
  hand.text(5, 73.5, 50, 3, { size: 1.8 });
}

/** A comment that says what the code can't, given the room it deserves. */
function comments(hand: Hand) {
  hand.box(6, 8, 48, 27, { weight: 0.3 });
  hand.rim(6, 8, 48, 25, [BLUE, undefined, OCHRE, undefined], 1.7);
  hand.box(9, 11, 9.5, 9.5, { paint: BLUE });
  hand.initial(11.2, 18.6, 6, "arched");
  hand.code(21, 11.4, ["// w w w w", "// w w w", "// w w w w"], 1.9);
  hand.code(9, 22.6, ["// w w w w w w", "// w w w w w", "// w w w"], 1.9);
  hand.code(6, 40, ["w w(w, w) {", "  w = w.w(w);", "  w w(w);", "}"], 2.1);
  hand.curve([[38, 41], [44, 40.4], [47.6, 38.6], [48, 36.4]], { weight: 0.28, color: `oklch(${RUST})` });
  hand.arrow([[47.6, 39], [48, 36]], { weight: 0.28, color: `oklch(${RUST})` });
  hand.text(41, 43.5, 15, 4, { size: 1.5 });
  // And one that only says it again.
  hand.code(6, 58.5, ["// w w", "w w;"], 2);
  hand.line([5, 59.6], [26, 59], { weight: 0.4, color: `oklch(${RUST})` });
  hand.line([5.4, 60.2], [25, 58.4], { weight: 0.3, color: `oklch(${RUST})` });
  hand.text(6, 68, 48, 5, { size: 1.8 });
}

/** Each left-hand page, and then the right-hand page across from it. */
const drawings = [depth, layers, tangled, untangled, leak, investment, errors, paths, twice, comments];
export const DRAWINGS = drawings.length;

/** Calfskin that's been around for six hundred years: blotchy, stained, and dirty at the edges. */
function vellum(hand: Hand, spineAt: "left" | "right") {
  const { pen } = hand;
  const { width, height } = PAGE;
  const blot = (x: number, y: number, r: number, color: string, strength: number) => {
    const shade = pen.createRadialGradient(x, y, 0, x, y, r);
    shade.addColorStop(0, `oklch(${color} / ${strength})`);
    shade.addColorStop(1, `oklch(${color} / 0)`);
    pen.fillStyle = shade;
    pen.fillRect(0, 0, width, height);
  };
  pen.fillStyle = VELLUM;
  pen.fillRect(0, 0, width, height);
  for (let i = 0; i < 26; i++) blot(hand.between(0, width), hand.between(0, height), hand.between(5, 20), i % 2 ? "0.79 0.055 75" : "0.96 0.018 90", 0.26);
  const outer = spineAt === "left" ? width : 0;
  for (let i = 0; i < 26; i++) {
    // Thumbs, mostly.
    const along = hand.between(0, 1);
    const [x, y] = i % 3 ? [outer, along * height] : [along * width, i % 2 ? 0 : height];
    blot(x, y, hand.between(3, 9), "0.6 0.065 62", 0.3);
  }
  for (let i = 0; i < 60; i++) hand.dot(hand.between(1, 59), hand.between(1, 83), hand.between(0.05, 0.22), "oklch(0.55 0.07 60 / 0.35)");
  const [from, to] = spineAt === "left" ? [0, 13] : [width, width - 13];
  const gutter = pen.createLinearGradient(from, 0, to, 0);
  gutter.addColorStop(0, "oklch(0.4 0.05 60 / 0.55)");
  gutter.addColorStop(1, "oklch(0.45 0.05 60 / 0)");
  pen.fillStyle = gutter;
  pen.fillRect(0, 0, width, height);
  pen.strokeStyle = "oklch(0.56 0.06 62 / 0.85)";
  pen.lineWidth = 0.5;
  pen.strokeRect(0, 0, width, height);
}

/** Any number past the drawings is a blank page. */
export function drawPage(pen: CanvasRenderingContext2D, index: number, spineAt: "left" | "right") {
  vellum(new Hand(pen, index + 41), spineAt);
  const draw = drawings[index] as ((hand: Hand) => void) | undefined;
  draw?.(new Hand(pen, index + 1));
}
