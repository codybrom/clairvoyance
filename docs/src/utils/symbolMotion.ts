// What each pillar's symbol does when its card is pointed at. Each motion acts
// out the pillar inside the symbol's outline, which never moves, and starts and
// ends on the symbol at rest so it can loop or stop without a jump.
import { LIT_GROWTH, NARROW, PLUS, RADII } from "./symbols";

const OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";

interface Motion {
  duration: number;
  /**
   * The part that repeats, in ms from the start. What's before it plays once on
   * the way in and what's after it once on the way out. The symbol must look
   * the same at both ends. Without this, the whole motion repeats.
   */
  loop?: [start: number, end: number];
  /** For line `i`, outermost first. Null for a line that holds still. */
  keyframes: (i: number, count: number) => Keyframe[] | null;
}

/** How big PillarCard draws line `i` while the card is lit. */
const litScale = (i: number) => 1 + i * LIT_GROWTH;
/** Shows the part of a line up to `done` of the way around, from the top. */
function wedge(done: number, centerY = 50): string {
  const STEPS = 12;
  const edge = Array.from({ length: STEPS + 1 }, (_, k) => {
    const angle = (done * 2 * Math.PI * k) / STEPS;
    return `${(50 + 200 * Math.sin(angle)).toFixed(2)}% ${(centerY - 200 * Math.cos(angle)).toFixed(2)}%`;
  });
  return `polygon(50% ${centerY}%, ${edge.join(", ")})`;
}
/** Draws a line by sweeping around its center, like a compass. */
function sweep(start: number, end: number, centerY: number): Keyframe[] {
  const STEPS = 12;
  return Array.from({ length: STEPS + 1 }, (_, step) => ({
    clipPath: wedge(step / STEPS, centerY),
    offset: step === STEPS ? end : start + ((end - start) * step) / STEPS,
  }));
}

// Points around each shape, for one that's 1 in size. Angles run clockwise
// from the top.
type Shape = (angle: number) => [x: number, y: number];
const TURN = 2 * Math.PI;
/** A shape given by how far it reaches in each direction. */
const radial =
  (reach: (angle: number) => number): Shape =>
  (angle) => [reach(angle) * Math.sin(angle), -reach(angle) * Math.cos(angle)];
/** A shape given by its top and bottom edges, for x from -1 to 1. */
const edged =
  (edge: (x: number, side: -1 | 1) => number): Shape =>
  (angle) => {
    const along = ((((angle + TURN / 4) % TURN) + TURN) % TURN) / TURN;
    const x = along < 0.5 ? 4 * along - 1 : 3 - 4 * along;
    return [x, edge(x, along < 0.5 ? -1 : 1)];
  };

const SHAPES = {
  circle: radial(() => 1),
  square: radial((a) => 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))),
  triangle: radial((a) => {
    const third = TURN / 3;
    return 0.5 / Math.cos((((a % third) + third) % third) - third / 2);
  }),
  half: radial((a) => (Math.cos(a) > -0.001 ? 1 : 0)),
  burst: radial((a) => 0.7 + 0.3 * Math.cos(12 * a)),
  blob: radial((a) => 0.8 + 0.22 * Math.sin(3 * a) + 0.14 * Math.cos(2 * a)),
  eye: edged((x, side) => side * (1 - x * x)),
  squiggle: edged((x) => Math.sin(x * 3 * Math.PI)),
  mustache: edged((x, side) => {
    const out = Math.abs(x);
    const thickness = 0.5 * Math.sqrt(1 - out) * (0.45 + 0.9 * Math.sin(Math.PI * out));
    return 0.45 * Math.sin(Math.PI * out) - 0.9 * out ** 4 + side * thickness;
  }),
};
interface Placed {
  shape: keyof typeof SHAPES;
  x: number;
  y: number;
  width: number;
  height?: number;
  /** In degrees. */
  tilt?: number;
}

// Everything Abstraction draws has this many points, so any shape can turn into
// any other. Twelve corners of four points each puts one on every corner.
const POINTS = 48;
const toPath = (points: number[][]) =>
  `path("M${points.map((point) => point.map((n) => n.toFixed(2)).join(" ")).join("L")}Z")`;
const placedPath = ({ shape, x, y, width, height = width, tilt = 0 }: Placed) => {
  const [sin, cos] = [Math.sin((tilt / 360) * TURN), Math.cos((tilt / 360) * TURN)];
  return toPath(
    Array.from({ length: POINTS }, (_, k) => {
      const [across, down] = SHAPES[shape](((k - 2) / POINTS) * TURN);
      const [dx, dy] = [across * width, down * height];
      return [x + dx * cos - dy * sin, y + dx * sin + dy * cos];
    }),
  );
};
const plusPath = (inset: number) => {
  const a = PLUS.arm - inset;
  const w = PLUS.side - inset;
  const corners = [
    [-w, -a], [w, -a], [w, -w], [a, -w], [a, w], [w, w],
    [w, a], [-w, a], [-w, w], [-a, w], [-a, -w], [-w, -w],
  ];
  return toPath(
    corners.flatMap(([x, y], c) => {
      const [nextX, nextY] = corners[(c + 1) % corners.length];
      return [0, 1, 2, 3].map((k) => [50 + x + ((nextX - x) * k) / 4, 50 + y + ((nextY - y) * k) / 4]);
    }),
  );
};

// The collages Abstraction makes, one after another. The first three pieces are
// the inner pluses and the rest turn up from nowhere.
const SOLID = [false, false, true, false, true, false, true];
const COLLAGES: Placed[][] = [
  // Nearly a face.
  [
    { shape: "eye", x: 51, y: 41, width: 27, height: 12, tilt: -9 },
    { shape: "circle", x: 54, y: 40, width: 8.5 },
    { shape: "circle", x: 55, y: 39, width: 4.5 },
    { shape: "burst", x: 20, y: 52, width: 10 },
    { shape: "mustache", x: 49, y: 63, width: 20, height: 9, tilt: 7 },
    { shape: "squiggle", x: 51, y: 20, width: 17, height: 3.5, tilt: -14 },
    { shape: "half", x: 47, y: 79, width: 9, tilt: 168 },
  ],
  // Soft things, adrift.
  [
    { shape: "blob", x: 42, y: 50, width: 23, tilt: 30 },
    { shape: "circle", x: 54, y: 19, width: 14 },
    { shape: "half", x: 54, y: 19, width: 9, tilt: 215 },
    { shape: "eye", x: 78, y: 48, width: 13, height: 6, tilt: 62 },
    { shape: "blob", x: 34, y: 53, width: 10, tilt: 140 },
    { shape: "squiggle", x: 52, y: 74, width: 19, height: 5, tilt: 74 },
    { shape: "burst", x: 66, y: 60, width: 6 },
  ],
  // Hard things, falling.
  [
    { shape: "square", x: 47, y: 47, width: 21, tilt: 19 },
    { shape: "square", x: 50, y: 50, width: 52, height: 2.2, tilt: -38 },
    { shape: "triangle", x: 64, y: 45, width: 14, tilt: 80 },
    { shape: "circle", x: 36, y: 58, width: 31 },
    { shape: "square", x: 27, y: 50, width: 3.5, height: 17, tilt: 24 },
    { shape: "triangle", x: 51, y: 77, width: 15, tilt: 200 },
    { shape: "circle", x: 45, y: 21, width: 5.5 },
  ],
  // An argument between the two.
  [
    { shape: "half", x: 50, y: 52, width: 28, tilt: -52 },
    { shape: "burst", x: 74, y: 50, width: 15, tilt: 9 },
    { shape: "square", x: 50, y: 24, width: 17, height: 4, tilt: -28 },
    { shape: "mustache", x: 24, y: 51, width: 15, height: 9, tilt: -75 },
    { shape: "half", x: 50, y: 56, width: 14, tilt: 128 },
    { shape: "eye", x: 50, y: 80, width: 14, height: 6, tilt: 12 },
    { shape: "circle", x: 50, y: 80, width: 3.5 },
  ],
];

// Clarity's threads have more points, so the tangle curves smoothly.
const THREAD = 120;
type Thread = number[][];
const thread = (at: (angle: number) => number[]): Thread =>
  Array.from({ length: THREAD }, (_, k) => at((k / THREAD) * TURN));
const loopOf = (r: number) => thread((a) => [50 + r * Math.sin(a), 50 - r * Math.cos(a)]);
/** One thread of the tangle. Changing `drift` makes it writhe. */
const tangled = (piece: number, drift: number) =>
  thread((a) => {
    const p = piece * 2.3;
    const x = 0.8 * Math.sin(2 * a + p + drift) + 0.35 * Math.sin(3 * a - p);
    const y = 0.8 * Math.cos(3 * a + p * 1.6 - drift) + 0.35 * Math.cos(a + p);
    const reach = Math.hypot(x, y) || 1;
    // Keeps it inside the outline.
    const held = (35 * Math.tanh(1.1 * reach)) / reach;
    return [50 + x * held, 50 + y * held];
  });
/**
 * Keyframes that take a thread from one shape to another a bit at a time.
 * `order` is when each point goes, from 0 for first to 1 for last.
 */
function comb(
  from: Thread,
  to: Thread,
  order: (point: number[], k: number) => number,
  start: number,
  end: number,
): Keyframe[] {
  const STEPS = 10;
  const OVERLAP = 0.45; // how much of the time any one point spends moving
  const soft = (t: number) => t * t * (3 - 2 * t);
  return Array.from({ length: STEPS + 1 }, (_, step) => ({
    d: toPath(
      from.map(([x, y], k) => {
        const since = step / STEPS - order(to[k], k) * (1 - OVERLAP);
        const done = soft(Math.min(Math.max(since / OVERLAP, 0), 1));
        return [x + (to[k][0] - x) * done, y + (to[k][1] - y) * done];
      }),
    ),
    offset: step === STEPS ? end : start + ((end - start) * step) / STEPS,
  }));
}

// One lap of Process's diamond: four sides, each run the same way. At each
// moment, where the marker is and how far around that is.
const CORNERS = [[0, -1], [NARROW, 0], [0, 1], [-NARROW, 0]];
const LAP = [0, 1, 2, 3].flatMap((side) =>
  [0, 1, 2, 3, 4, 5, 6].map((step) => {
    const t = step / 6;
    const eased = t * t * (3 - 2 * t);
    const [from, to] = [CORNERS[side], CORNERS[(side + 1) % 4]];
    const [x, y] = [0, 1].map((axis) => from[axis] + (to[axis] - from[axis]) * eased);
    const around = ((Math.atan2(x, -y) / TURN) + 1) % 1;
    return { time: (side + t) / 4, x, y, around: side === 3 && step === 6 ? 1 : around };
  }),
);

/** How far down a star its center is, in percent: its lowest points don't reach as far as its top one. */
const STAR_CENTER = 100 / (1 + Math.cos(Math.PI / 5));

const MOTIONS: Record<string, Motion> = {
  // Structure: the star goes back to the drawing board. Construction lines are
  // laid down, then each inner star is drafted onto them, over and over.
  Star: {
    duration: 5000,
    loop: [2300, 4600],
    keyframes: (i) => {
      if (i === 0) return null;
      const at = (ms: number) => ms / 5000;
      const shown = { clipPath: "inset(-50%)" };

      if (i <= 3) {
        const drafted = (start: number) => [
          ...sweep(at(start), at(start + 560), STAR_CENTER).map((k) => ({ ...k, opacity: 1 })),
          { ...shown, opacity: 1, offset: at(start + 560) },
        ];
        const first = 750 + (i - 1) * 420;
        const again = 3000 + (i - 1) * 420;
        return [
          { ...shown, opacity: 1, offset: 0 },
          { ...shown, opacity: 0, offset: at(300) },
          { ...shown, opacity: 0, offset: at(first) },
          ...drafted(first),
          { ...shown, opacity: 1, offset: at(2600) },
          { ...shown, opacity: 0, offset: at(2900) },
          { ...shown, opacity: 0, offset: at(again) },
          ...drafted(again),
          { ...shown, opacity: 1, offset: 1 },
        ];
      }

      // Spokes, lines between points, circle, marks.
      const start = [100, 250, 300, 650][i - 4];
      const end = start + [400, 500, 600, 150][i - 4];
      const FAINT = 0.65;
      const reveal: Keyframe[] = [
        [
          { clipPath: `circle(0% at 50% ${STAR_CENTER}%)`, offset: at(start), easing: OUT },
          { clipPath: `circle(120% at 50% ${STAR_CENTER}%)`, offset: at(end) },
        ],
        [
          { clipPath: "inset(-5% -5% 105% -5%)", offset: at(start), easing: IN_OUT },
          { clipPath: "inset(-5% -5% -5% -5%)", offset: at(end) },
        ],
        sweep(at(start), at(end), 50),
        [{ ...shown, offset: at(start) }, { ...shown, offset: at(end) }],
      ][i - 4];
      const marks = i === 7;
      return [
        { ...shown, opacity: 0, offset: 0 },
        { ...shown, opacity: 0, offset: at(start) },
        ...reveal.map((k, n) => ({ ...k, opacity: marks && n === 0 ? 0 : FAINT })),
        { ...shown, opacity: FAINT, offset: at(end) },
        { ...shown, opacity: FAINT, offset: at(4600) },
        { ...shown, opacity: 0, offset: 1 },
      ];
    },
  },

  // Abstraction: the inner shapes stop being pluses, other pieces join them,
  // and they fall into one odd collage after another.
  Plus: {
    duration: 5600,
    loop: [1200, 4800],
    keyframes: (i) => {
      if (i === 0) return null;
      const piece = i - 1;
      const plus = i < RADII.Plus.length;
      const at = (ms: number) => ms / 5600;
      const SOLID_FILL = { fill: "currentColor", fillOpacity: "1" };
      const NO_FILL = { fill: "currentColor", fillOpacity: "0" };

      // Browsers that can't change a path's shape move the pluses around instead.
      const morphs = CSS.supports("d", 'path("M0 0")');
      if (!morphs && !plus) return null;
      const fill = SOLID[piece] ? SOLID_FILL : NO_FILL;
      const pose = (n: number): Keyframe => {
        const placed = COLLAGES[n][piece];
        const { x, y, width, tilt = 0 } = placed;
        if (morphs) return { d: placedPath(placed), opacity: 1, ...fill };
        return {
          translate: `${x - 50}px ${y - 50}px`,
          scale: String(Math.min(width, 20) / (PLUS.arm - RADII.Plus[i])),
          rotate: `${tilt}deg`,
          ...fill,
        };
      };
      const nowhere: Placed = { ...COLLAGES[0][piece], width: 0, height: 0 };
      const home: Keyframe = !morphs
        ? { translate: "0px 0px", scale: "1", rotate: "0deg", ...NO_FILL }
        : plus
          ? { d: plusPath(RADII.Plus[i]), opacity: 1, ...NO_FILL }
          : { d: placedPath(nowhere), opacity: 0, ...fill };

      // The pieces go one by one, out of order.
      const late = [0, 120, 40, 200, 80, 240, 160][piece];
      const move = (from: Keyframe, to: Keyframe, start: number): Keyframe[] => [
        { ...from, offset: at(start + late), easing: IN_OUT },
        { ...to, offset: at(start + late + 420) },
      ];
      return [
        { ...home, offset: 0 },
        ...move(home, pose(0), 0),
        ...move(pose(0), pose(1), 1200),
        ...move(pose(1), pose(2), 2100),
        ...move(pose(2), pose(3), 3000),
        ...move(pose(3), pose(0), 3900),
        ...move(pose(0), home, 4800),
        { ...home, offset: 1 },
      ];
    },
  },

  // Clarity: the rings get into a tangle, then come loose one at a time, each
  // thread easing back into a clean circle.
  Circle: {
    duration: 4200,
    keyframes: (i) => {
      if (i === 0) return null;
      const at = (ms: number) => ms / 4200;
      const KNOTTED = 650;
      const loosens = 1350 + (i - 1) * 550;
      const clear = loosens + 1100;

      // Browsers that can't change a path's shape tip the rings over instead.
      if (!CSS.supports("d", 'path("M0 0")')) {
        const ring = { scale: "1 1", rotate: "0deg" };
        const tipped = { scale: "1 0.35", rotate: `${i * 60}deg` };
        return [
          { ...ring, offset: 0, easing: IN_OUT },
          { ...tipped, offset: at(KNOTTED) },
          { ...tipped, offset: at(loosens), easing: IN_OUT },
          { ...ring, offset: at(clear) },
          { ...ring, offset: 1 },
        ];
      }

      const ring = loopOf(RADII.Circle[i]);
      const together = () => 0;
      // From the top, down both sides at once, so the thread never breaks.
      const around = (_: number[], k: number) => 1 - Math.abs((2 * k) / THREAD - 1);
      return [
        { d: toPath(ring), offset: 0 },
        ...comb(ring, tangled(i, 0), together, at(60), at(KNOTTED)),
        // Pulled tighter before it gives.
        ...comb(tangled(i, 0), tangled(i, 0.8), together, at(KNOTTED), at(loosens)),
        ...comb(tangled(i, 0.8), ring, around, at(loosens), at(clear)),
        { d: toPath(ring), offset: 1 },
      ];
    },
  },

  // Process: the same four steps every lap, and every lap turns out the same
  // thing. Each diamond moves out a size to make room for the next.
  Diamond: {
    duration: 4040,
    loop: [2020, 3820],
    keyframes: (i) => {
      if (i === 0) return null;
      const at = (ms: number) => ms / 4040;
      const LAPS = [220, 2020];
      const SHIFT = 360;
      const LAP_TIME = 1440;
      const END = 3820;

      if (i < RADII.Diamond.length) {
        const size = (n: number) => RADII.Diamond[n] * (n ? litScale(n) : 1);
        const scale = (n: number) => String(size(n) / size(i));
        const whole = { clipPath: wedge(1), opacity: 1 };
        // Which line this one is as each lap starts. The one that reaches the
        // outline comes back as the next to be drawn.
        const places = [i, i === 1 ? 3 : i - 1];
        const last = places[1] === 1 ? 3 : places[1] - 1;
        return [
          { scale: scale(i), ...whole, offset: 0 },
          ...LAPS.flatMap((start, lap): Keyframe[] => {
            const place = places[lap];
            const shift: Keyframe[] = [
              { scale: scale(place), ...whole, offset: at(start), easing: IN_OUT },
              { scale: scale(place - 1), ...whole, offset: at(start + SHIFT) },
            ];
            if (place !== 1) return shift;
            return [
              ...shift,
              ...LAP.map(({ time, around }) => ({
                scale: scale(3),
                clipPath: wedge(around),
                opacity: 1,
                offset: at(start + SHIFT + time * LAP_TIME),
              })),
              { scale: scale(3), ...whole, offset: at(start + SHIFT + LAP_TIME) },
            ];
          }),
          { scale: scale(last), ...whole, offset: at(END) },
          { scale: scale(last), ...whole, offset: 1 },
        ];
      }

      const ink = { fill: "currentColor", fillOpacity: "1", opacity: 1 };
      const spot = (x: number, y: number) => `${(x * 44).toFixed(2)}px ${(y * 44).toFixed(2)}px`;
      const corner = i - RADII.Diamond.length;
      if (corner < 4) {
        const [x, y] = CORNERS[corner];
        const stop = (scale: number) => ({ ...ink, translate: spot(x, y), scale: String(scale) });
        return [
          { ...stop(0), offset: 0, easing: OUT },
          { ...stop(1), offset: at(200) },
          ...LAPS.flatMap((start): Keyframe[] => {
            // The top is where a lap ends; the others are passed on the way.
            const reached = start + SHIFT + ((corner || 4) / 4) * LAP_TIME;
            return [
              { ...stop(1), offset: at(reached - 130), easing: OUT },
              { ...stop(2), offset: at(reached - 20), easing: IN_OUT },
              { ...stop(1), offset: at(reached + (corner ? 200 : 0)) },
            ];
          }),
          { ...stop(1), offset: at(END), easing: IN_OUT },
          { ...stop(0), offset: 1 },
        ];
      }

      const marker = (x: number, y: number, scale = 1) => ({
        ...ink,
        translate: spot(x, y),
        scale: String(scale),
      });
      return [
        { ...marker(0, -1, 0), offset: 0, easing: OUT },
        { ...marker(0, -1), offset: at(200) },
        ...LAPS.flatMap((start) =>
          LAP.map(({ time, x, y }) => ({
            ...marker(x, y),
            offset: at(start + SHIFT + time * LAP_TIME),
          })),
        ),
        { ...marker(0, -1), offset: at(END), easing: IN_OUT },
        { ...marker(0, -1, 0), offset: 1 },
      ];
    },
  },

  // Diagnostic: the second and fourth lines join the first and last, to make
  // room. The middle one goes flat, and a heartbeat sweeps across it like a
  // monitor, over and over.
  Waves: {
    duration: 3800,
    loop: [1800, 3100],
    keyframes: (i) => {
      if (i === 0 || i === 4) return null;
      const at = (ms: number) => ms / 3800;
      const [FLAT, SWEPT, LEAVE, CALM] = [500, 1800, 3100, 3350].map(at);
      // Flattens toward the middle line, which is the symbol's center.
      const tall = (by: number) => ({ scale: `1 ${by}` });
      // Insets from the left and right. The top and bottom are far outside, so
      // a flattened line keeps its full thickness.
      const show = (left: number, right: number) => ({
        clipPath: `inset(-900px ${right}% -900px ${left}%)`,
      });
      const all = show(-2, -2);
      const none = show(-2, 102);
      // Ahead of the sweep, past a small gap.
      const [aheadStart, aheadEnd] = [show(3, -2), show(107, -2)];

      // The sweep being drawn.
      if (i === 5)
        return [
          { ...tall(1), ...none, opacity: 1, offset: 0 },
          { ...tall(1), ...none, opacity: 1, offset: FLAT },
          { ...tall(1), ...all, opacity: 1, offset: SWEPT },
          { ...tall(1), ...none, opacity: 1, offset: SWEPT },
          { ...tall(1), ...all, opacity: 1, offset: LEAVE, easing: IN_OUT },
          { ...tall(0.02), ...all, opacity: 1, offset: CALM },
          { ...tall(0.02), ...none, opacity: 0, offset: CALM },
          { ...tall(0.02), ...none, opacity: 0, offset: 1 },
        ];
      // The one before it, which fades like a monitor's glow as it's drawn over.
      if (i === 6)
        return [
          { ...aheadStart, opacity: 0, offset: 0 },
          { ...aheadStart, opacity: 0, offset: SWEPT },
          { ...aheadStart, opacity: 1, offset: SWEPT },
          { ...show(55, -2), opacity: 0.12, offset: (SWEPT + LEAVE) / 2 },
          { ...aheadEnd, opacity: 0, offset: LEAVE },
          { ...aheadEnd, opacity: 0, offset: 1 },
        ];

      if (i !== 2) {
        const joined = { translate: `0px ${RADII.Waves[i === 1 ? 0 : 4] - RADII.Waves[i]}px` };
        const home = { translate: "0px 0px" };
        return [
          { ...home, offset: 0, easing: IN_OUT },
          { ...joined, offset: FLAT },
          { ...joined, offset: CALM, easing: IN_OUT },
          { ...home, offset: 1 },
        ];
      }

      const calm = { ...tall(0.02), ...all };
      return [
        { ...tall(1), ...all, offset: 0, easing: IN_OUT },
        { ...calm, offset: FLAT },
        // The first sweep draws over it.
        { ...tall(0.02), ...aheadStart, offset: FLAT },
        { ...tall(0.02), ...aheadEnd, offset: SWEPT },
        { ...tall(0.02), ...aheadEnd, offset: CALM },
        { ...calm, offset: CALM, easing: IN_OUT },
        { ...tall(1), ...all, offset: 1 },
      ];
    },
  },
};

interface Playing {
  motion: Motion;
  animations: Animation[];
  /** Held: pointed at, so it repeats. Once: one run through. Resting: going back. */
  mode: "held" | "once" | "resting";
}

const playing = new WeakMap<SVGElement, Playing>();

// The longest it takes to get back to rest, in ms.
const REST = 320;

const timeOf = ({ animations, motion }: Playing) => {
  const time = Number(animations[0].currentTime);
  return motion.loop ? time : time % motion.duration;
};
const moveTo = ({ animations }: Playing, time: number) => {
  for (const a of animations) a.currentTime = time;
};

/** Repeats a motion's loop while it's held, or skips it for a single run. */
function steer(svg: SVGElement, state: Playing) {
  const [start, end] = state.motion.loop!;
  let skipped = false;
  const check = () => {
    if (playing.get(svg) !== state || state.mode === "resting") return;
    const now = timeOf(state);
    if (state.mode === "held") {
      if (now >= end) moveTo(state, start + ((now - end) % (end - start)));
    } else if (now >= start) {
      if (!skipped) moveTo(state, now + end - start);
      skipped = true;
    }
    if (!skipped) requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
}

/**
 * Plays the symbol's motion until stopSymbol, or once through in `within` ms.
 * Returns its animations; there are none for people who want less motion.
 */
export function playSymbol(svg: SVGElement, within?: number): Animation[] {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
  const current = playing.get(svg);
  if (current && !within) {
    if (current.mode === "resting") {
      // Pointed at again on its way back: carry on from here.
      current.mode = "held";
      current.animations.forEach((a) => a.play());
      if (current.motion.loop) steer(svg, current);
    }
    return current.animations;
  }
  current?.animations.forEach((a) => a.cancel());

  const motion = MOTIONS[svg.dataset.symbol!];
  const { duration, loop } = motion;
  const paths = [...svg.querySelectorAll<SVGPathElement>("svg > path, g > path")];
  const animations = paths.flatMap((path, i) => {
    const keyframes = motion.keyframes(i, paths.length);
    // A held loop is moved back by steer. Filling means it can't blink off
    // if that comes a frame late.
    const timing: KeyframeAnimationOptions = loop
      ? { duration, fill: "forwards" }
      : { duration, iterations: within ? 1 : Infinity };
    return keyframes ? [path.animate(keyframes, timing)] : [];
  });
  const state: Playing = { motion, animations, mode: within ? "once" : "held" };
  playing.set(svg, state);
  if (within) {
    const length = loop ? duration - (loop[1] - loop[0]) : duration;
    for (const a of animations) a.playbackRate = length / within;
    Promise.all(animations.map((a) => a.finished)).then(
      () => {
        animations.forEach((a) => a.cancel());
        if (playing.get(svg) === state) playing.delete(svg);
      },
      () => {}, // Replaced by another run.
    );
  }
  if (loop) steer(svg, state);
  return animations;
}

/**
 * The quickest way from `time` to rest: back to the start or on to the end.
 * Both ends of a loop look the same, so it can also cross from one to the other.
 */
function wayBack({ duration, loop }: Motion, time: number): [from: number, to: number][] {
  const routes: [number, number][][] = [[[time, 0]], [[time, duration]]];
  if (loop) routes.push([[time, loop[0]], [loop[1], duration]]);
  const length = (route: [number, number][]) =>
    route.reduce((sum, [from, to]) => sum + Math.abs(to - from), 0);
  return routes.reduce((best, route) => (length(route) < length(best) ? route : best));
}

/** Takes the symbol back to rest, fast, from wherever it is. */
export function stopSymbol(svg: SVGElement) {
  const state = playing.get(svg);
  if (state?.mode !== "held") return;
  state.mode = "resting";
  state.animations.forEach((a) => a.pause());

  const route = wayBack(state.motion, timeOf(state));
  const total = route.reduce((sum, [from, to]) => sum + Math.abs(to - from), 0);
  const length = Math.min(REST, total);
  let began: number | undefined;
  const step = (now: number) => {
    if (playing.get(svg) !== state || state.mode !== "resting") return;
    began ??= now;
    const done = Math.min((now - began) / length, 1);
    if (done >= 1 || !length) {
      state.animations.forEach((a) => a.cancel());
      playing.delete(svg);
      return;
    }
    // Quick off the mark, soft at the end.
    let left = (1 - (1 - done) ** 2) * total;
    for (const [from, to] of route) {
      const span = Math.abs(to - from);
      if (left <= span) {
        moveTo(state, from + Math.sign(to - from) * left);
        break;
      }
      left -= span;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
