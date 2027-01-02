// The light in deckBox3d: what rushes out when the seal breaks, and the circle
// that holds up the house of cards. In millimeters, like everything on the table.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Vector3,
  type Quaternion,
  type Texture,
} from "three";
import { GLYPH_SIZE, MANDALA, glyph, mandala, spark, type Pillar } from "./deckArt";
import { progress, smooth, type Frame } from "./motion";

const { PI } = Math;
const GOLD = new Color("#f0962e");

type Light = Mesh<PlaneGeometry, MeshBasicMaterial>;

function light(size: number, map: Texture): Light {
  return new Mesh(
    new PlaneGeometry(size, size),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide, opacity: 0 }),
  );
}

/** The mandala, with layers that turn against each other. */
class Circle extends Group {
  private drawings: Light[];

  constructor(textures: Texture[]) {
    super();
    this.drawings = textures.map((map) => light(MANDALA.size, map));
    // Just enough apart to be drawn in order.
    this.drawings.forEach((drawing, i) => (drawing.position.z = 0.3 + i * 0.3));
    this.add(...this.drawings);
  }

  show(opacity: number, angles: number[]) {
    this.drawings.forEach((drawing, i) => {
      drawing.material.opacity = opacity;
      drawing.rotation.z = angles[i];
    });
  }
}

class Sparks extends Points<BufferGeometry, PointsMaterial> {
  constructor(private total: number) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(total * 3), 3));
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(total * 4), 4));
    super(
      geometry,
      new PointsMaterial({ map: spark(), sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false }),
    );
    this.frustumCulled = false;
  }

  /** `each` gives a spark's position and how bright it is, from 0 to 1. */
  show(each: (i: number) => [x: number, y: number, z: number, brightness: number]) {
    const { position, color } = this.geometry.attributes;
    for (let i = 0; i < this.total; i++) {
      const [x, y, z, brightness] = each(i);
      position.setXYZ(i, x, y, z);
      color.setXYZW(i, GOLD.r, GOLD.g, GOLD.b, brightness);
    }
    position.needsUpdate = color.needsUpdate = true;
  }
}

/** The pillars' symbols, all turned to face you. */
function symbols(textures: Texture[], faceYou: Quaternion) {
  return textures.map((map) => {
    const symbol = light(GLYPH_SIZE, map);
    symbol.quaternion.copy(faceYou);
    return symbol;
  });
}

/** How long it takes for everything to get out of the box and fade, in seconds. */
export const RELEASE_TIME = 2.2;

/** A ring of light, sparks and the pillars' symbols, all rushing out of the box. */
class Release {
  readonly group = new Group();
  private ring: Circle;
  private sparks = new Sparks(150);
  private symbols: Light[];
  private time = Infinity;

  constructor(circle: Texture[], glyphs: Texture[], faceYou: Quaternion) {
    this.ring = new Circle(circle);
    this.ring.quaternion.copy(faceYou);
    this.ring.position.z = -95;
    this.symbols = symbols(glyphs, faceYou);
    this.group.add(this.ring, this.sparks, ...this.symbols);
    this.group.visible = false;
  }

  set sparkSize(pixels: number) {
    this.sparks.material.size = pixels * 1.15;
  }

  /** `mouth` is the top of the open box. */
  begin(mouth: Vector3) {
    this.group.position.copy(mouth);
    this.time = 0;
  }

  step(frame: Frame) {
    this.time += frame.dt;
    const { time } = this;
    this.group.visible = time < RELEASE_TIME;
    if (!this.group.visible) return;
    frame.keepGoing();

    const open = 1 - (1 - progress(time, 0, 1.3)) ** 3;
    this.ring.scale.setScalar(0.06 + open * 0.8);
    this.ring.show(1 - smooth(progress(time, 0.55, 1)), [open * 1.2, open * -1.8, open * 2.6]);

    this.symbols.forEach((symbol, i) => {
      // Spiraling up and away, one after another.
      const t = progress(time, 0.06 * i, 1.7);
      const out = 1 - (1 - t) ** 2;
      const angle = (i / this.symbols.length) * 2 * PI + out * 4.5;
      symbol.position.set(Math.cos(angle) * out * 92, out * 105 - 5, Math.sin(angle) * out * 60);
      symbol.scale.setScalar(0.25 + out * 0.85);
      symbol.material.opacity = Math.min(1, t * 8) * (1 - smooth(progress(t, 0.55, 0.45)));
    });

    this.sparks.show((i) => {
      // Thrown up and out like a fountain, each at its own speed.
      const age = Math.max(0, time - (i % 10) * 0.025);
      const angle = i * 2.4;
      const speed = 35 + ((i * 37) % 100) * 1.5;
      const up = 110 + ((i * 61) % 100) * 2.1;
      return [
        Math.cos(angle) * (12 + speed * age),
        up * age - 130 * age * age,
        Math.sin(angle) * (4 + speed * age * 0.7),
        age ? 1 - progress(age, 0.5 + (i % 6) * 0.14, 0.6) : 0,
      ];
    });
  }
}

/** How much bigger the circle is than its drawing, to reach all the way around the house. */
const GROWN = 1.35;

/** The circle of light that holds up the house, and the symbols around it. */
class Summoning {
  readonly group = new Group();
  private circle: Circle;
  private sparks = new Sparks(110);
  private symbols: Light[];
  private calling = false;
  private strength = 0;
  /** Seconds since it began, and since it let go. */
  private time = 0;
  private burst = 0;

  constructor(circle: Texture[], glyphs: Texture[], faceYou: Quaternion) {
    this.circle = new Circle(circle);
    this.circle.rotation.x = -PI / 2;
    this.sparks.scale.set(GROWN, 1, GROWN);
    this.symbols = symbols(glyphs, faceYou);
    this.group.add(this.circle, this.sparks, ...this.symbols);
    this.group.visible = false;
  }

  set sparkSize(pixels: number) {
    this.sparks.material.size = pixels;
  }

  begin() {
    this.calling = true;
    this.time = this.burst = 0;
  }

  /** Lets go of the cards, and the symbols scatter. */
  end() {
    this.calling = false;
  }

  step(frame: Frame) {
    const { calling } = this;
    this.time += frame.dt;
    if (!calling) this.burst += frame.dt;
    this.strength = MathUtils.damp(this.strength, calling ? 1 : 0, calling ? 3 : 5, frame.dt);
    if (!calling && this.strength < 0.01) this.strength = 0;
    this.group.visible = this.strength > 0;
    if (!this.group.visible) return;
    frame.keepGoing();

    // It spins up from nothing.
    const open = smooth(progress(this.time, 0, 1.3));
    const windUp = (1 - open) * 4;
    this.circle.scale.setScalar(GROWN * (0.15 + 0.85 * open + this.burst * 0.5));
    this.circle.show(open * this.strength, [this.time * 0.22 - windUp, this.time * -0.34 + windUp, this.time * 0.5 - windUp]);

    const sparkle = this.strength * progress(this.time, 0.7, 0.6);
    this.sparks.show((i) => {
      const life = this.time * (0.9 + (i % 7) * 0.12) + i * 0.618;
      const age = life % 1;
      // Thrown off the rim as it turns, from somewhere new each time around.
      const angle = (i * 2.4 + Math.floor(life) * 1.7) % (2 * PI);
      const fling = age * (22 + (i % 5) * 9);
      return [
        Math.cos(angle) * MANDALA.rim - Math.sin(angle) * fling,
        1 + age * (30 + (i % 4) * 14) - age * age * 34,
        Math.sin(angle) * MANDALA.rim + Math.cos(angle) * fling,
        (1 - age) * sparkle,
      ];
    });

    this.symbols.forEach((symbol, i) => {
      // Up from the circle one after another, then around and around.
      const up = smooth(progress(this.time, 0.25 + i * 0.16, 1.5));
      const angle = (i / this.symbols.length) * 2 * PI + this.time * 0.75;
      const radius = MathUtils.lerp(130, 160, up) + this.burst * 260;
      symbol.position.set(
        Math.cos(angle) * radius,
        8 + up * (150 + Math.sin(this.time * 1.1 + i * 2.5) * 95) + this.burst * 60,
        Math.sin(angle) * radius,
      );
      symbol.scale.setScalar(0.4 + 0.6 * up + this.burst);
      symbol.material.opacity = up * this.strength;
    });
  }
}

/** All the magic on the table. `faceYou` turns something flat toward the visitor. */
export class Magic {
  readonly group = new Group();
  readonly release: Pick<Release, "begin">;
  readonly summoning: Pick<Summoning, "begin" | "end">;
  private effects: [Release, Summoning];

  constructor(pillars: Pillar[], faceYou: Quaternion) {
    const [circle, glyphs] = [mandala(), pillars.map(glyph)];
    const release = new Release(circle, glyphs, faceYou);
    const summoning = new Summoning(circle, glyphs, faceYou);
    this.release = release;
    this.summoning = summoning;
    this.effects = [release, summoning];
    this.group.add(release.group, summoning.group);
  }

  set sparkSize(pixels: number) {
    for (const effect of this.effects) effect.sparkSize = pixels;
  }

  step(frame: Frame) {
    for (const effect of this.effects) effect.step(frame);
  }
}
