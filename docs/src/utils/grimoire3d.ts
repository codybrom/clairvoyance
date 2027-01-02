// The Grimoire as a real object. Closed, it's small, and something in it is awake:
// the engravings smolder, more so as you get close, and cinders drift off them.
// Point at it or tap it and it grows, lies down and opens, its pages turn
// themselves, and the pillars' symbols fly out. Drag to turn it, and click for the
// next page. It's measured in millimeters. It opens around its spine, which runs
// up the y axis: pages lie along +x before they're turned and along -x after, and
// angles count from +x up through +z, toward you.
import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  FrontSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RepeatWrapping,
  Vector3,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { glyph, print, spark, vivid, type Pillar } from "./deckArt";
import { BOARD as COVER_SIZE, COVER } from "./grimoireCover";
import { DRAWINGS, PAGE, drawPage, numbersBetween } from "./manuscript";
import { smooth, type Frame } from "./motion";
import { Stage3d } from "./stage3d";

const { PI, sin, cos, max, min } = Math;
const { clamp, lerp, damp, degToRad: rad } = MathUtils;

const BOARD = { ...COVER_SIZE, thickness: 2.4 };
const LEAVES = 30;
/** Between one page and the next. */
const GAP = 0.6;
const SPINE = LEAVES * GAP + 0.8;
/** How many pages have been turned when it opens, and when it starts over. */
const OPENS_AT = 10;
const TURNS_TO = LEAVES - 6;
/** Seconds between pages turning. */
const READING = 1.7;
/** How long it stays closed on a touch screen, in ms. */
const OPENS_ITSELF_MS = 2200;

/** Upright at the deck's angle, facing the text beside it, or lying down. */
const STANDING = { x: rad(20), y: rad(-24), z: 0, height: 4, zoom: 0.8 };
const LYING = { x: rad(-54), y: 0, z: rad(-9), height: -30, zoom: 0.88 };

/** Where the symbols hover, in mm from the middle of the picture. */
const HOVER = [
  [-47, 17],
  [-25.5, 38],
  [0, 47],
  [25.5, 38],
  [47, 17],
];

/** Dyed the color of the sky an hour after sunset. */
const LEATHER = "oklch(0.22 0.035 248)";
const LEATHER_DARK = "oklch(0.16 0.025 248)";
/** Room around the element for things to swing and fly into, as a share of its width. */
const ROOM = 0.14;
const SPARKS = 260;

// ---- Artwork.

/** Something drawn in one color, `spread` mm wider than usual. */
type Tooling = (pen: CanvasRenderingContext2D, spread: number) => void;

/** Calfskin: mottled, creased, and rubbed pale from being handled. */
function leather(pen: CanvasRenderingContext2D, width: number, height: number, seed: number) {
  const between = numbersBetween(seed);
  pen.fillStyle = LEATHER;
  pen.fillRect(0, 0, width, height);
  const blot = (x: number, y: number, r: number, color: string, strength: number) => {
    const shade = pen.createRadialGradient(x, y, 0, x, y, r);
    shade.addColorStop(0, `oklch(${color} / ${strength})`);
    shade.addColorStop(1, `oklch(${color} / 0)`);
    pen.fillStyle = shade;
    pen.fillRect(0, 0, width, height);
  };
  for (let i = 0; i < 110; i++) blot(between(0, width), between(0, height), between(2, 12), i % 2 ? "0.13 0.025 250" : "0.3 0.045 242", 0.3);
  for (let i = 0; i < 34; i++) {
    // Worn along the edges most of all.
    const along = between(0, 1);
    const [x, y] = [[along * width, 0], [along * width, height], [0, along * height], [width, along * height]][i % 4];
    blot(x, y, between(1.5, 5), "0.42 0.04 235", 0.3);
  }
  for (const [x, y] of [[0, 0], [width, 0], [0, height], [width, height]]) blot(x, y, 6, "0.48 0.04 230", 0.45);
}

/** The bumps in it, where lighter is higher: pores, creases, and whatever's pressed in. */
function grain(pen: CanvasRenderingContext2D, width: number, height: number, seed: number, tool: Tooling) {
  const between = numbersBetween(seed + 1);
  pen.fillStyle = "rgb(150 150 150)";
  pen.fillRect(0, 0, width, height);
  const pebbles = Math.round(width * height * 2.2);
  for (let i = 0; i < pebbles; i++) {
    pen.fillStyle = i % 2 ? "rgb(195 195 195 / 0.5)" : "rgb(95 95 95 / 0.5)";
    pen.beginPath();
    pen.ellipse(between(0, width), between(0, height), between(0.15, 0.55), between(0.12, 0.35), between(0, PI), 0, 2 * PI);
    pen.fill();
  }
  pen.strokeStyle = "rgb(70 70 70 / 0.55)";
  for (let i = 0; i < width; i++) {
    let [x, y, way] = [between(0, width), between(0, height), between(0, 2 * PI)];
    pen.lineWidth = between(0.08, 0.2);
    pen.beginPath();
    pen.moveTo(x, y);
    for (let n = 0; n < 6; n++) {
      way += between(-0.6, 0.6);
      [x, y] = [x + cos(way) * 1.6, y + sin(way) * 1.6];
      pen.lineTo(x, y);
    }
    pen.stroke();
  }
  pen.fillStyle = pen.strokeStyle = "rgb(60 60 60 / 0.5)";
  tool(pen, 0.45);
  pen.fillStyle = pen.strokeStyle = "rgb(0 0 0)";
  tool(pen, 0);
}

/** Shared by everything that smolders: seconds, and how brightly, from 0 to 1. */
const ember = { time: { value: 0 }, heat: { value: 0 } };

/** Leather with a design pressed into it, and something glowing at the bottom of the grooves. */
function binding(width: number, height: number, seed: number, tool: Tooling, paint: (pen: CanvasRenderingContext2D) => void = () => {}) {
  const map = print(width, height, (pen) => {
    leather(pen, width, height, seed);
    paint(pen);
    pen.fillStyle = pen.strokeStyle = "oklch(0.09 0.02 250 / 0.6)";
    tool(pen, 0.3);
    // What's left of the gold.
    pen.fillStyle = pen.strokeStyle = "oklch(0.72 0.09 82 / 0.62)";
    tool(pen, 0);
  }, 15);
  const bumps = print(width, height, (pen) => grain(pen, width, height, seed, tool), 12);
  const glow = print(width, height, (pen) => {
    pen.fillStyle = "black";
    pen.fillRect(0, 0, width, height);
    for (const [spread, strength] of [[2.2, 0.05], [1.3, 0.08], [0.6, 0.16], [0, 1]]) {
      pen.fillStyle = pen.strokeStyle = `rgb(255 255 255 / ${strength})`;
      tool(pen, spread);
    }
  }, 13);
  const material = new MeshPhongMaterial({
    map,
    bumpMap: bumps,
    bumpScale: 2.2,
    specular: new Color(0.14, 0.15, 0.17),
    shininess: 20,
    emissive: new Color(1, 1, 1),
    emissiveMap: glow,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { emberTime: ember.time, emberHeat: ember.heat });
    shader.fragmentShader = `uniform float emberTime;\nuniform float emberHeat;\n${shader.fragmentShader}`.replace(
      "#include <emissivemap_fragment>",
      `
      float groove = texture2D(emissiveMap, vEmissiveMapUv).r;
      vec2 spot = vEmissiveMapUv * vec2(6.4, 8.8);
      // Heat wandering around under the leather.
      float drift = sin(spot.x * 1.3 + emberTime * 0.55 + sin(spot.y * 0.9 - emberTime * 0.3) * 1.6)
        + sin(spot.y * 1.1 - emberTime * 0.42 + sin(spot.x * 0.8 + emberTime * 0.25) * 1.8);
      float flicker = 0.92 + 0.08 * sin(emberTime * 9.0 + spot.x * 7.0 + spot.y * 5.0);
      float heat = (smoothstep(0.1, 1.9, drift) * (0.75 + emberHeat * 0.6) + emberHeat * 0.55) * flicker;
      totalEmissiveRadiance = groove * heat * mix(vec3(0.95, 0.5, 0.1), vec3(1.0, 0.84, 0.5), smoothstep(0.2, 1.0, heat)) * 1.35;
      `,
    );
  };
  return material;
}

const coverTooling: Tooling = (pen, spread) => {
  pen.lineWidth = 0.2 + spread;
  pen.stroke(new Path2D(COVER.fine));
  pen.lineWidth = 0.42 + spread;
  pen.stroke(new Path2D(COVER.deep));
};

/** Where the cords are that the pages are sewn to, which show through the spine. */
const CORDS = [13, 28.5, 44, 59.5, 75];
const spineTooling: Tooling = (pen, spread) => {
  pen.lineWidth = 0.25 + spread;
  for (const y of CORDS) {
    for (const edge of [-2.4, 2.4]) {
      pen.beginPath();
      pen.moveTo(0, y + edge);
      pen.lineTo(SPINE, y + edge);
      pen.stroke();
    }
  }
  for (const y of [20.75, 36.25, 51.75, 67.25]) {
    for (let i = 0; i < 8; i++) {
      const turn = (i / 8) * 2 * PI;
      pen.beginPath();
      pen.ellipse(SPINE / 2 + cos(turn) * 2.6, y + sin(turn) * 2.6, 2, 0.75, turn, 0, 2 * PI);
      pen.stroke();
    }
  }
};

/** The insides of the covers: leather folded over the edges, with vellum pasted on top. */
function liningPrint() {
  const { width, height } = BOARD;
  return print(width, height, (pen) => {
    leather(pen, width, height, 23);
    pen.drawImage(pagePrint(DRAWINGS, "left").image as HTMLCanvasElement, 3, 3, width - 6, height - 6);
  }, 8);
}

function pagePrint(index: number, spineAt: "left" | "right") {
  return print(PAGE.width, PAGE.height, (pen) => drawPage(pen, index, spineAt), 11);
}

// ---- Parts.

function board(outside: Material, inside: Material, outsideIs: "front" | "back") {
  const edge = new MeshLambertMaterial({ color: new Color().setStyle(toRgb(LEATHER_DARK)) });
  const sides = outsideIs === "front" ? [outside, inside] : [inside, outside];
  const { width, height, thickness } = BOARD;
  const mesh = new Mesh(new RoundedBoxGeometry(width, height, thickness, 3, 0.9), [edge, edge, edge, edge, ...sides]);
  // Turns around its left edge, with its inside on the axis.
  mesh.position.set(width / 2, 0, ((outsideIs === "front" ? 1 : -1) * thickness) / 2);
  const hinge = new Group();
  hinge.add(mesh);
  return hinge;
}

/** Rounded, with the cords standing out. */
function buildSpine(inside: Material) {
  const edge = new MeshLambertMaterial({ color: new Color().setStyle(toRgb(LEATHER_DARK)) });
  const geometry = new BoxGeometry(SPINE, BOARD.height, 1, 20, 176, 1);
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const across = clamp(at.getX(i) / SPINE + 0.5, 0, 1);
    const down = BOARD.height / 2 - at.getY(i);
    const cord = CORDS.reduce((most, y) => max(most, 1 - ((down - y) / 1.7) ** 2), 0);
    at.setX(i, at.getX(i) + SPINE / 2);
    at.setZ(i, at.getZ(i) < 0 ? 0 : 1.5 + sin(PI * across) ** 0.8 * 2.4 + Math.sqrt(cord) * 1.1 * sin(PI * across) ** 0.3);
  }
  geometry.computeVertexNormals();
  const spine = new Group();
  spine.add(new Mesh(geometry, [edge, edge, edge, edge, binding(SPINE, BOARD.height, 13, spineTooling), inside]));
  return spine;
}

/** Three reads rgb() but not oklch(), so let a canvas convert it. */
function toRgb(color: string): string {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  pen.fillStyle = color;
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
  return `rgb(${r}, ${g}, ${b})`;
}

const SEGMENTS = 22;
const ROWS = 10;

interface Leaf {
  group: Group;
  geometry: PlaneGeometry;
  /** Seconds until it moves, and how long it takes to go all the way over. */
  wait: number;
  takes: number;
  target: 0 | 1;
  /** How far over it is, from 0 to 1, before and after smoothing. */
  progress: number;
  over: number;
  /** Which way its free edge lags: 1 on its way over, -1 on its way back. */
  trail: number;
  shape: LeafShape;
  /** What it was last bent to, so it's only done again when something changes. */
  bent: string;
}

/** What makes each sheet of vellum its own, at every row from top to bottom. */
interface LeafShape {
  /** How far its free edge sticks out, in mm, compared to a neat page. */
  reach: number[];
  /** How far it rises above where it would be in a neat stack. */
  ripple: number[];
  tall: number;
}

/**
 * Sheets that were cut by hand and have warped since. Some neighbors touch and
 * some gape, but they only ever share out the same height, so none cross.
 */
function leafShapes(): LeafShape[] {
  const between = numbersBetween(77);
  const waves = Array.from({ length: LEAVES }, () => ({ at: between(0, 2 * PI), rate: between(1.5, 5), size: between(0.2, 1), wide: between(-3, 1.6), tall: between(0.965, 1.02) }));
  const rows = Array.from({ length: ROWS + 1 }, (_, i) => i / ROWS);
  const ripples = rows.map((down) => {
    const gaps = waves.slice(1).map(({ at, rate, size }) => 0.12 + size * (1 + sin(at + down * rate)) ** 2.2);
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    let under = 0;
    // Counting up from the back cover.
    const heights = [0, ...gaps.reverse().map((gap) => (under += (0.55 + 0.45 * (gap / mean)) * GAP))].reverse();
    return heights.map((height, i) => height - (LEAVES - 1 - i) * GAP);
  });
  return waves.map(({ at, wide, tall }, i) => ({
    ripple: ripples.map((row) => row[i]),
    reach: rows.map((down) => wide + sin(at * 3 + down * 7) * 0.5 + sin(at + down * 19) * 0.3),
    tall,
  }));
}

function buildLeaves(): Leaf[] {
  // Right-hand pages get the odd drawings, and left-hand pages the even ones.
  const kinds = Array.from({ length: DRAWINGS / 2 }, (_, i) => i * 2);
  const fronts = kinds.map((kind) => new MeshLambertMaterial({ map: pagePrint(kind + 1, "left"), side: FrontSide }));
  const backs = kinds.map((kind) => {
    const map = pagePrint(kind, "right");
    // Seen from behind, it would be mirrored.
    map.wrapS = RepeatWrapping;
    map.repeat.x = -1;
    return new MeshLambertMaterial({ map, side: BackSide });
  });
  const shapes = leafShapes();
  return Array.from({ length: LEAVES }, (_, i) => {
    const geometry = new PlaneGeometry(PAGE.width, PAGE.height, SEGMENTS, ROWS);
    const group = new Group();
    group.add(new Mesh(geometry, fronts[i % kinds.length]), new Mesh(geometry, backs[(i + 1) % kinds.length]));
    return { group, geometry, wait: 0, takes: 1, target: 0, progress: 0, over: 0, trail: 1, shape: shapes[i], bent: "" };
  });
}

/**
 * Bends a page. It's bound to the inside of the spine, so it goes wherever the
 * spine does. From there it climbs to the top of its stack, and while it's being
 * turned its free edge lags behind. `hinge` is the spine's angle.
 */
function bend(leaf: Leaf, index: number, hinge: number) {
  const { geometry, over, trail, shape } = leaf;
  const now = `${over} ${trail} ${hinge}`;
  if (leaf.bent === now) return;
  leaf.bent = now;
  const CLIMB = 7;
  const bound = (LEAVES - 1 - index) * GAP + 0.5;
  // A little off the spine, on the side the pages are on.
  let x = bound * cos(hinge) + 0.2 * sin(hinge);
  let z = bound * sin(hinge) - 0.2 * cos(hinge);
  // The cover's hinge is at the far edge of the spine, and its pages lie on it.
  const height = lerp(bound, SPINE * sin(hinge) + index * GAP + 0.3, over);
  const climb = (height - z) / CLIMB;
  const lag = sin(PI * over) * 1.15 * trail;
  const at = geometry.attributes.position as BufferAttribute;
  const step = PAGE.width / SEGMENTS;
  for (let i = 0; i <= SEGMENTS; i++) {
    const along = i / SEGMENTS;
    const angle = PI * over + (1 - 2 * over) * climb * Math.exp((-(along + 0.5 / SEGMENTS) * PAGE.width) / CLIMB) - lag * along;
    for (let row = 0; row <= ROWS; row++) {
      // Out of line by this much along the page, and this much above it.
      const out = shape.reach[row] * along ** 3;
      const up = shape.ripple[row] * smooth(along) * (1 - 2 * over);
      at.setXYZ(row * (SEGMENTS + 1) + i, x + cos(angle) * out, (0.5 - row / ROWS) * PAGE.height * shape.tall, z + sin(angle) * out + up);
    }
    x += cos(angle) * step;
    z += sin(angle) * step;
  }
  at.needsUpdate = true;
  geometry.computeVertexNormals();
}

function buildShadow() {
  const blur = print(128, 128, (pen) => {
    const ink = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
    ink.addColorStop(0, "rgb(20 28 48 / 0.5)");
    ink.addColorStop(0.55, "rgb(20 28 48 / 0.25)");
    ink.addColorStop(1, "rgb(20 28 48 / 0)");
    pen.fillStyle = ink;
    pen.fillRect(0, 0, 128, 128);
  }, 1);
  const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: blur, transparent: true, depthWrite: false }));
  shadow.renderOrder = -1;
  return shadow;
}

/** Specks of light that drift up and go out. */
class Sparks {
  readonly points: Points;
  private readonly life = new Float32Array(SPARKS);
  private readonly speed = new Float32Array(SPARKS * 2);
  private readonly at = new BufferAttribute(new Float32Array(SPARKS * 3), 3);
  private readonly color = new BufferAttribute(new Float32Array(SPARKS * 4), 4);
  private next = 0;

  constructor(readonly material = new PointsMaterial({ map: spark(), vertexColors: true, transparent: true, depthTest: false, sizeAttenuation: false })) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", this.at);
    geometry.setAttribute("color", this.color);
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
  }

  /** Lingering ones hang in the air like cinders. */
  emit(x: number, y: number, color: Color, lingering = false) {
    const i = (this.next = (this.next + 1) % SPARKS);
    this.life[i] = lingering ? 1.8 : 1;
    const loose = lingering ? 1 : 9;
    this.at.setXYZ(i, x + (Math.random() - 0.5) * loose, y + (Math.random() - 0.5) * loose, 60);
    this.speed[i * 2] = (Math.random() - 0.5) * 22;
    this.speed[i * 2 + 1] = 4 + Math.random() * 20;
    this.color.setXYZW(i, color.r, color.g, color.b, 1);
  }

  /** Returns whether any are still lit. */
  step(dt: number): boolean {
    let lit = false;
    for (let i = 0; i < SPARKS; i++) {
      if (this.life[i] <= 0) continue;
      lit = true;
      this.life[i] = max(0, this.life[i] - dt / 1.2);
      this.at.setX(i, this.at.getX(i) + this.speed[i * 2] * dt);
      this.at.setY(i, this.at.getY(i) + this.speed[i * 2 + 1] * dt);
      this.color.setW(i, min(1, this.life[i]));
    }
    this.at.needsUpdate = this.color.needsUpdate = true;
    return lit;
  }
}

/** Arrives a little too far, then settles. */
const spring = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

export function openGrimoire(stage: HTMLElement, pillars: Pillar[]) {
  // Scaled from mm to the page, where one unit is one CSS pixel.
  const world = new Group();
  const book = new Group();
  const middle = new Group(); // moves the middle of the book to where it turns
  const lining = new MeshLambertMaterial({ map: liningPrint() });
  const cover = binding(BOARD.width, BOARD.height, 5, coverTooling);
  const back = board(cover, lining, "back");
  const spine = buildSpine(lining);
  const front = board(cover, lining, "front");
  const pages = new Group();
  const leaves = buildLeaves();
  const shadow = buildShadow();
  pages.add(...leaves.map((leaf) => leaf.group));
  middle.add(back, spine, front, pages);
  book.add(middle);

  const symbols = pillars.map((pillar) => {
    const material = new MeshBasicMaterial({ map: glyph(pillar), transparent: true, depthTest: false });
    const mesh = new Mesh(new PlaneGeometry(34, 34), material);
    mesh.renderOrder = 2;
    mesh.visible = false;
    return { mesh, out: 0, wait: 0, color: new Color().setStyle(toRgb(vivid(pillar.hue))) };
  });
  const sparks = new Sparks();
  sparks.points.renderOrder = 3;
  world.add(shadow, book, ...symbols.map((symbol) => symbol.mesh), sparks.points);

  const picture = new Stage3d(stage, { object: world, distance: 1700, layout, step });
  const wake = () => picture.wake();
  const standing = { ...STANDING };

  function layout() {
    const size = stage.offsetWidth;
    // The page can ask for it to be bigger while it's closed.
    standing.zoom = Number(getComputedStyle(stage).getPropertyValue("--closed-zoom")) || STANDING.zoom;
    picture.fit(-size * ROOM, -size * ROOM, size * (1 + 2 * ROOM), stage.offsetHeight + size * 2 * ROOM);
    world.scale.setScalar(size / 128);
    sparks.material.size = clamp(size / 110, 2, 4) * picture.pixelRatio;
  }

  // ---- What the visitor is doing.
  let hovering = false;
  let tapped = false;
  let dragging: { id: number; x: number; y: number; moved: number } | null = null;
  /** How far it's been turned by hand, and how far that's been followed. */
  const asked = { tip: 0, heading: 0 };
  const turned = { tip: 0, heading: 0 };

  const wanted = () => hovering || tapped || dragging !== null;
  let opened = false;
  let split = 0;
  let untilTurn = 0;

  /** Sends a page over, or back. */
  function send(index: number, target: 0 | 1, wait: number, takes: number) {
    Object.assign(leaves[index], { target, wait, takes });
  }
  function open() {
    opened = true;
    split = OPENS_AT;
    untilTurn = 2;
    leaves.forEach((_, i) => i < split && send(i, 1, 0.16 + i * 0.018, 0.85));
    symbols.forEach((symbol, i) => (symbol.wait = 0.6 + i * 0.13));
  }
  function close() {
    opened = false;
    leaves.forEach((leaf, i) => leaf.progress > 0 && send(i, 0, max(0, split - 1 - i) * 0.012, 0.55));
  }
  function turnPage() {
    untilTurn = READING;
    if (split < TURNS_TO) send(split++, 1, 0, 1.15);
    else {
      // Out of pages, so it flips back to where it started.
      while (split > OPENS_AT) send(--split, 0, (TURNS_TO - 1 - split) * 0.07, 0.75);
      untilTurn = READING + 1;
    }
  }

  stage.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    hovering = true;
    wake();
  });
  stage.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch") return;
    hovering = false;
    wake();
  });
  stage.addEventListener("dragstart", (event) => event.preventDefault());
  stage.addEventListener("mousedown", (event) => event.preventDefault());
  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || dragging) return;
    dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0 };
    // From the start, or letting go outside the book would go unnoticed.
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointermove", (event) => {
    if (event.pointerId !== dragging?.id) return;
    const [dx, dy] = [event.clientX - dragging.x, event.clientY - dragging.y];
    dragging.moved += Math.hypot(dx, dy);
    Object.assign(dragging, { x: event.clientX, y: event.clientY });
    if (dragging.moved <= 6) return;
    stage.classList.add("is-held");
    const perPixel = PI / (stage.offsetWidth * 1.15);
    asked.tip = clamp(asked.tip + dy * perPixel, -0.9, 0.9);
    asked.heading += dx * perPixel;
    wake();
  });
  const release = (event: PointerEvent) => {
    if (event.pointerId !== dragging?.id) return;
    const clicked = event.type === "pointerup" && dragging.moved <= 6;
    dragging = null;
    stage.classList.remove("is-held");
    // Then it swings back the short way around.
    asked.tip = 0;
    asked.heading = 0;
    turned.heading = MathUtils.euclideanModulo(turned.heading + PI, 2 * PI) - PI;
    if (clicked && event.pointerType === "touch") tapped = !tapped;
    else if (clicked && opened && !picture.prefersStill) turnPage();
    wake();
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);

  // ---- Motion.
  let lying = 0;
  let ajar = 0;
  let coverWait = 0;
  /** How close the pointer is, from 0 to 1. */
  let near = 0;
  const CINDERS = ["oklch(0.76 0.15 80)", "oklch(0.7 0.17 65)"].map((color) => new Color().setStyle(toRgb(color)));
  const spot = new Vector3();
  /** Lets a cinder go from somewhere in the engravings. */
  function cinder() {
    const turn = Math.random() * 2 * PI;
    if (Math.random() < 0.5) spot.set(BOARD.width / 2 + cos(turn) * 21, sin(turn) * 21, BOARD.thickness);
    else {
      const [side, along] = [Math.random() < 0.5 ? 0.09 : 0.91, 0.08 + Math.random() * 0.84];
      const [u, v] = Math.random() < 0.5 ? [side, along] : [along, side];
      spot.set(u * BOARD.width, (v - 0.5) * BOARD.height, BOARD.thickness);
    }
    world.worldToLocal(front.localToWorld(spot));
    sparks.emit(spot.x, spot.y, CINDERS[Math.floor(Math.random() * CINDERS.length)], true);
  }
  let clock = 0;

  function step(frame: Frame) {
    const { dt, still } = frame;
    clock += dt;
    if (wanted() !== opened) {
      if (opened) close();
      else open();
      coverWait = opened ? 0 : 0.3;
    }
    if (dragging) frame.keepGoing();
    /** Runs a value from 0 to 1, or back, in so many seconds. */
    const run = (value: number, target: number, seconds: number) => {
      if (value === target) return value;
      frame.keepGoing();
      return still ? target : value < target ? min(target, value + dt / seconds) : max(target, value - dt / seconds);
    };
    lying = run(lying, opened ? 1 : 0, 0.95);
    coverWait = max(0, coverWait - dt);
    if (coverWait === 0 || still) ajar = run(ajar, opened ? 1 : 0, opened ? 0.85 : 0.6);
    else frame.keepGoing();

    if (opened && !still) {
      frame.keepGoing();
      untilTurn -= dt;
      if (untilTurn <= 0) turnPage();
    }
    for (const leaf of leaves) {
      if (leaf.wait > 0 && !still) {
        leaf.wait -= dt;
        frame.keepGoing();
      } else leaf.progress = run(leaf.progress, leaf.target, leaf.takes);
    }

    // Pages can't pass through each other, or the cover.
    const coverOver = max(smooth(ajar), smooth(leaves[0].progress));
    let limit = coverOver;
    for (const leaf of leaves) limit = leaf.over = min(limit, smooth(leaf.progress));

    // The spine goes half as far around as the cover, and takes the pages with it.
    const hinge = (PI / 2) * (1 + coverOver);
    spine.rotation.y = -hinge;
    front.position.set(SPINE * cos(hinge), 0, SPINE * sin(hinge));
    front.rotation.y = -PI * coverOver;
    leaves.forEach((leaf, i) => {
      leaf.trail = still ? 1 : damp(leaf.trail, leaf.target ? 1 : -1, 12, dt);
      bend(leaf, i, hinge);
    });

    // Lies down, or stands up, around its middle.
    const down = smooth(lying);
    middle.position.set(lerp(-BOARD.width / 2, SPINE / 2, coverOver), 0, lerp(-SPINE / 2, 0, coverOver));
    turned.tip = frame.settle(turned.tip, asked.tip, dragging ? 22 : 5, 0.001);
    turned.heading = frame.settle(turned.heading, asked.heading, dragging ? 22 : 5, 0.001);
    // Floats like the cards do elsewhere on the site, and less once it's open.
    const float = still ? 0 : sin((clock / 7) * 2 * PI) * (1 - down * 0.5);
    const blend = (key: keyof typeof STANDING) => lerp(standing[key], LYING[key], down);
    // Lying down, a turn to the side is a spin on the table.
    book.rotation.set(
      blend("x") + turned.tip,
      blend("y") + turned.heading * (1 - down),
      blend("z") + turned.heading * down + float * 0.01,
    );
    book.position.y = blend("height") + float * 1.7;
    book.scale.setScalar(blend("zoom"));

    // Farther below it than if it were standing on something, and softer as it rises.
    shadow.position.set(lerp(3, 0, down), lerp(-50, -46, down), -90);
    shadow.scale.set(lerp(74, 160, down) - float * 4, lerp(13, 66, down) - float, 1);
    shadow.material.opacity = lerp(0.6, 0.85, down) - float * 0.12;

    symbols.forEach((symbol, i) => {
      const { mesh, color } = symbol;
      if (opened && symbol.wait > 0 && !still) symbol.wait -= dt;
      else symbol.out = run(symbol.out, opened ? 1 : 0, opened ? 1.15 : 0.3);
      const { out } = symbol;
      mesh.visible = out > 0;
      if (!mesh.visible) return;
      const [x, y] = HOVER[i];
      const way = opened ? spring(out) : smooth(out);
      // Up out of the middle of the book, curling around on the way.
      const curl = opened ? sin(PI * out) * (i % 2 ? 17 : -17) : 0;
      const bob = still ? 0 : sin(clock * 1.4 + i * 1.3) * 1.5 * out;
      mesh.position.set(x * way + curl, lerp(-26, y, way) + bob, 40);
      mesh.rotation.z = (1 - way) * (i % 2 ? 2.6 : -2.6) + (still ? 0 : sin(clock * 1.1 + i) * 0.07);
      mesh.scale.setScalar(max(0.01, min(1, out * 1.7)));
      mesh.material.opacity = min(1, out * 4);
      if (!still && opened && Math.random() < (out < 1 ? 55 : 1.6) * dt) sparks.emit(mesh.position.x, mesh.position.y, color);
    });
    ember.time.value = clock;
    ember.heat.value = frame.settle(ember.heat.value, opened ? 1 : near * 0.85, 4, 0.001);
    if (!still && lying < 0.3) {
      frame.keepGoing();
      if (Math.random() < (1.3 + near * 5) * dt) cinder();
    }
    if (sparks.step(dt)) frame.keepGoing();
  }

  // ---- It can tell when you're close.
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !picture.isVisible) return;
    const { x, y, width, height } = stage.getBoundingClientRect();
    const away = Math.hypot(event.clientX - x - width / 2, event.clientY - y - height / 2);
    near = clamp(1.6 - away / (width * 0.8), 0, 1);
  });

  picture.open();
  stage.classList.add("is-ready");

  // A touch screen can't point at it, so there it opens by itself, once you've
  // had a look at the cover. Unless you get to it first.
  if (matchMedia("(hover: none)").matches && !picture.prefersStill) {
    const opening = setTimeout(() => {
      tapped = true;
      wake();
    }, OPENS_ITSELF_MS);
    stage.addEventListener("pointerdown", () => clearTimeout(opening), { once: true });
  }
}
