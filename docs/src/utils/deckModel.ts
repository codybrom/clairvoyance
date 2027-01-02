// The box, its cards and its shadow, as objects to put on the table in deckBox3d.
// In millimeters.
import {
  BackSide,
  CanvasTexture,
  FrontSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector3,
  type Texture,
} from "three";
import { BOX, CARD, NOTCH, STOCK, board, boxBack, boxFront, boxSide, cardBack, cardFace, type Face, type Pillar } from "./deckArt";

const { PI } = Math;

/** The lid, hinged at the back of the box, and its tongue: how long they are, and how far they lean from upright when open. */
export const LID = { length: BOX.depth - 0.8, open: MathUtils.degToRad(-12) };
export const TONGUE = { length: 15.5, open: MathUtils.degToRad(24) };

/** A sheet of board seen from both sides. Its print faces +z. */
function sheet(shape: Shape | [number, number], front: Texture, back: Texture, size: [number, number]): Group {
  const geometry = Array.isArray(shape) ? new PlaneGeometry(...shape) : new ShapeGeometry(shape, 24);
  if (!Array.isArray(shape)) {
    // Shapes use their own coordinates for the texture. Stretch it over the sheet.
    const at = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / size[0] + 0.5, at.getY(i) / size[1] + 0.5);
  }
  const group = new Group();
  group.add(
    new Mesh(geometry, new MeshLambertMaterial({ map: front, side: FrontSide })),
    new Mesh(geometry, new MeshLambertMaterial({ map: back, side: BackSide })),
  );
  return group;
}

function rounded(width: number, height: number, top: number, bottom = top): Shape {
  const [x, y] = [width / 2, height / 2];
  const shape = new Shape();
  shape.moveTo(-x + bottom, -y);
  shape.lineTo(x - bottom, -y);
  if (bottom) shape.absarc(x - bottom, -y + bottom, bottom, -PI / 2, 0, false);
  shape.lineTo(x, y - top);
  shape.absarc(x - top, y - top, top, 0, PI / 2, false);
  shape.lineTo(-x + top, y);
  shape.absarc(-x + top, y - top, top, PI / 2, PI, false);
  shape.lineTo(-x, -y + bottom);
  if (bottom) shape.absarc(-x + bottom, -y + bottom, bottom, PI, PI * 1.5, false);
  return shape;
}

export function buildBox(pillars: Pillar[]) {
  const { width: w, height: h, depth: d } = BOX;
  const inside = board(w, h, STOCK.inside);
  const box = new Group();

  const notched = new Shape();
  notched.moveTo(-w / 2, -h / 2);
  notched.lineTo(w / 2, -h / 2);
  notched.lineTo(w / 2, h / 2);
  notched.lineTo(NOTCH, h / 2);
  notched.absarc(0, h / 2, NOTCH, 0, PI, true);
  notched.lineTo(-w / 2, h / 2);
  const front = sheet(notched, boxFront(pillars), inside, [w, h]);
  front.position.z = d / 2;

  const back = sheet([w, h], boxBack(), inside, [w, h]);
  back.position.z = -d / 2;
  back.rotation.y = PI;

  const sidePrint = boxSide();
  const sides = [-1, 1].map((side) => {
    const wall = sheet([d, h], sidePrint, inside, [d, h]);
    wall.position.x = (side * w) / 2;
    wall.rotation.y = (side * PI) / 2;
    return wall;
  });

  const bottom = sheet([w, d], board(w, d, STOCK.face), inside, [w, d]);
  bottom.position.y = -h / 2;
  bottom.rotation.x = PI / 2;

  // Hinged at the back. Everything turns around its bottom edge.
  const lid = new Group();
  lid.position.set(0, h / 2, -d / 2);
  const lidSheet = sheet([w, LID.length], board(w, LID.length, STOCK.lid), board(w, LID.length, STOCK.inside), [w, LID.length]);
  lidSheet.position.y = LID.length / 2;
  lidSheet.rotation.y = PI;

  const tongue = new Group();
  tongue.position.y = LID.length;
  const tongueWidth = w - 2.4;
  const tongueSheet = sheet(
    rounded(tongueWidth, TONGUE.length, 8, 0),
    board(tongueWidth, TONGUE.length, STOCK.lid, [8, 8, 0, 0]),
    board(tongueWidth, TONGUE.length, "oklch(0.3 0.04 255)", [8, 8, 0, 0]),
    [tongueWidth, TONGUE.length],
  );
  tongueSheet.position.y = TONGUE.length / 2;
  tongueSheet.rotation.y = PI;
  tongue.add(tongueSheet);
  lid.add(lidSheet, tongue);

  box.add(front, back, ...sides, bottom, lid);
  return { box, lid, tongue };
}

/**
 * `count` cards, so there are a few of each. They're in order by pillar, and the
 * copies are apart, so you don't see two of the same together. `copy` is 0 for
 * the first of its kind.
 */
export function buildCards(faces: Face[], pillars: Pillar[], count: number) {
  const shape = rounded(CARD.width, CARD.height, CARD.corner);
  const back = cardBack(pillars);
  const prints = faces.map(cardFace);
  const pillarOf = (face: Face) => pillars.findIndex(({ icon }) => icon === face.icon);
  return Array.from({ length: count }, (_, i) => ({ face: i % faces.length, copy: Math.floor(i / faces.length) }))
    .sort((a, b) => pillarOf(faces[a.face]) - pillarOf(faces[b.face]))
    .map(({ face, copy }) => ({ group: sheet(shape, prints[face], back, [CARD.width, CARD.height]), copy }));
}

export function buildShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext("2d")!;
  const blur = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  blur.addColorStop(0, "rgb(20 28 48 / 0.6)");
  blur.addColorStop(0.5, "rgb(20 28 48 / 0.28)");
  blur.addColorStop(1, "rgb(20 28 48 / 0)");
  pen.fillStyle = blur;
  pen.fillRect(0, 0, 128, 128);
  const material = new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false });
  const shadow = new Mesh(new PlaneGeometry(BOX.width * 1.55, BOX.depth * 5), material);
  shadow.rotation.order = "YXZ";
  shadow.rotation.x = -PI / 2;
  return shadow;
}

/** The corners of the box with its lid open, to keep it off the table and in view. */
export const CORNERS = (() => {
  const { width: w, height: h, depth: d } = BOX;
  const fold = [h / 2 + LID.length * Math.cos(LID.open), -d / 2 + LID.length * Math.sin(LID.open)];
  const tip = [fold[0] + TONGUE.length * Math.cos(TONGUE.open), fold[1] + TONGUE.length * Math.sin(TONGUE.open)];
  return [-w / 2, w / 2].flatMap((x) =>
    [[-h / 2, -d / 2], [-h / 2, d / 2], [h / 2, -d / 2], [h / 2, d / 2], fold, tip].map(([y, z]) => new Vector3(x, y, z)),
  );
})();
