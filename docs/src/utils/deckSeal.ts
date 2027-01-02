// The paper seal that holds the box in deckBox3d shut, and the light that gets
// out around it. In millimeters, like everything on the table.
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { BOX, SEAL, sealLight, sealPrint } from "./deckArt";
import { progress, smooth, type Frame } from "./motion";

const { PI } = Math;
const half = SEAL.width / 2;
/** How tightly the paper curls as it's peeled, in mm. */
const CURL = 4.5;
/** How far it has swung down by the time it's torn through, in radians. */
const SWING = 0.55;

/** How far down the front the seal goes. It has scooped corners, like an old ticket. */
const bottomAt = (x: number) => {
  const fromEdge = half - Math.abs(x);
  return -SEAL.front + (fromEdge < SEAL.scoop ? Math.sqrt(SEAL.scoop ** 2 - fromEdge ** 2) : 0);
};
/** The raggedness of the tear, in mm. */
const jagAt = (x: number) => 0.5 + Math.abs(Math.sin(x * 2.1) * 0.9 + Math.sin(x * 5.3 + 1) * 0.6);

const COLUMNS = 48;
const ROWS = 26;

/** A sheet of paper that can bend. `from` and `to` are its edges, measured up from the fold. */
class Paper {
  readonly geometry = new BufferGeometry();
  private rest: [number, number][] = [];

  constructor(from: (x: number) => number, to: number) {
    const uv: number[] = [];
    const index: number[] = [];
    for (let column = 0; column <= COLUMNS; column++) {
      const x = -half + (column / COLUMNS) * SEAL.width;
      for (let row = 0; row <= ROWS; row++) {
        const y = MathUtils.lerp(from(x), to, row / ROWS);
        this.rest.push([x, y]);
        // The print runs over the fold, which is at y = 0.
        uv.push(x / SEAL.width + 0.5, (y + SEAL.front) / (SEAL.front + SEAL.top));
        if (column < COLUMNS && row < ROWS) {
          const at = column * (ROWS + 1) + row;
          index.push(at, at + ROWS + 1, at + 1, at + 1, at + ROWS + 1, at + ROWS + 2);
        }
      }
    }
    this.geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.rest.length * 3), 3));
    this.geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    this.geometry.setIndex(index);
    this.bend((x, y) => [x, y, 0]);
  }

  bend(shape: (x: number, y: number) => [number, number, number]) {
    const { position } = this.geometry.attributes;
    this.rest.forEach(([x, y], i) => position.setXYZ(i, ...shape(x, y)));
    position.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}

/** Smooth noise, for shaders. */
const BLOTCH = `
  float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float blotch(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(speck(i), speck(i + vec2(1, 0)), f.x), mix(speck(i + vec2(0, 1)), speck(i + vec2(1, 1)), f.x), f.y);
  }`;

/** How far up the light reaches, in mm. */
const SMOKE = 62;

/** Light getting out through a crack, as if through smoke that curls as it rises. */
const RAYS = {
  vertexShader: `
    varying vec2 at;
    void main() {
      at = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform float time;
    uniform float strength;
    uniform float span;
    varying vec2 at;
    ${BLOTCH}
    float smoke(vec2 p) {
      return 0.5 * blotch(p) + 0.27 * blotch(p * 2.1 + 7.3) + 0.15 * blotch(p * 4.3 + 3.1) + 0.08 * blotch(p * 8.7);
    }
    void main() {
      // In mm, from the middle of the crack. It sways more the higher it gets.
      float up = at.y * ${SMOKE.toFixed(1)};
      float x = (at.x - 0.5) * span * 1.5;
      float sway = smoke(vec2(x * 0.03 + 4.0, up * 0.035 - time * 0.3)) - 0.5;
      x = (x + sway * 30.0 * at.y) / (1.0 + at.y * 0.25);
      float ends = 1.0 - smoothstep(span * 0.22, span * 0.5, abs(x));

      // Folds in the smoke, turned over on themselves, drifting up.
      vec2 p = vec2(x * 0.085, up * 0.04 - time * 0.42);
      vec2 fold = vec2(smoke(p + vec2(0.0, time * 0.08)), smoke(p + vec2(5.2, 1.3 - time * 0.06)));
      float wisps = smoothstep(0.34, 0.78, smoke(p + 1.9 * fold));
      // Brighter in some places along the crack than in others, and they wander.
      float shaft = smoothstep(0.2, 0.85, smoke(vec2(x * 0.07 + time * 0.05, time * 0.13)));
      // The more light there is, the higher it gets.
      float reach = clamp(strength, 0.0, 1.0);
      float fade = pow(max(0.0, 1.0 - at.y / (0.35 + 0.65 * reach)), 2.0);
      float rise = fade * (0.12 + 0.88 * wisps) * (0.25 + 0.75 * shaft) * 1.15;
      float edge = exp(-up * 0.75) * (0.55 + 0.45 * shaft);
      vec3 color = mix(vec3(0.93, 0.56, 0.16), vec3(1.0, 0.84, 0.52), max(edge, fade * wisps * 0.5));
      gl_FragColor = vec4(color, min(1.0, rise + edge) * ends * strength);
    }`,
};

/**
 * Lets a material burn away from the torn edge down, with a charred, glowing rim.
 * `burnt` goes from 0 to 1.
 */
function burnable<M extends Material>(material: M, burnt: { value: number }): M {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.burnt = burnt;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 burnAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nburnAt = uv;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float burnt;
        varying vec2 burnAt;
${BLOTCH}`,
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        float fromTear = 1.0 - burnAt.y / ${(SEAL.front / (SEAL.front + SEAL.top)).toFixed(4)};
        vec2 mm = burnAt * vec2(${SEAL.width.toFixed(1)}, ${(SEAL.front + SEAL.top).toFixed(1)});
        float left = fromTear * 0.62 + blotch(mm * 0.28) * 0.27 + blotch(mm * 1.1) * 0.11 - (burnt * 1.3 - 0.25);
        if (left < 0.0) discard;
        gl_FragColor.rgb = mix(vec3(0.1, 0.06, 0.04), gl_FragColor.rgb, smoothstep(0.05, 0.2, left));
        gl_FragColor.rgb = mix(vec3(1.0, 0.72, 0.28), gl_FragColor.rgb, smoothstep(0.015, 0.05, left));`,
      );
  };
  return material;
}

/** How long it takes to tear, to burn up and to put itself back, in seconds. */
const TEARING = 0.85;
const BURNING = 1.9;
const MENDING = 2;

type State = "whole" | "tearing" | "falling" | "gone" | "mending";

/**
 * It tears across the fold, from left to right. The front half comes away and
 * burns up as it falls, and the rest stays on the lid.
 */
export class Seal {
  private state: State = "whole";
  /** Seconds since that changed. */
  private since = 0;
  private time = 0;

  private paper = new Paper(bottomAt, 0);
  private stub = new Paper(() => 0, SEAL.top);
  private front: Mesh<BufferGeometry, MeshLambertMaterial>;
  private engraving: Mesh<BufferGeometry, MeshBasicMaterial>;
  private rays: Mesh<PlaneGeometry, ShaderMaterial>[];

  /** How far its bottom edge is lifted, how far across it's torn, and how much has burned, from 0 to 1. */
  private lift = 0;
  private rip = 0;
  private burnt = { value: 0 };
  private glow = 0;

  /** Where the front half appears when it mends, and how fast it moves when it falls. */
  private from = { position: new Vector3(), turn: new Quaternion() };
  private velocity = new Vector3();

  /** Once it's torn, the front half moves around the `table`. */
  constructor(
    private box: Object3D,
    lid: Object3D,
    private table: Object3D,
    private onBreak: () => void,
  ) {
    const map = sealPrint();
    const burns = <M extends Material>(material: M) => burnable(material, this.burnt);
    this.front = new Mesh(this.paper.geometry, burns(new MeshLambertMaterial({ map })));
    const back = new Mesh(this.paper.geometry, burns(new MeshLambertMaterial({ color: "#cfc3a4", side: BackSide })));
    this.engraving = new Mesh(
      this.paper.geometry,
      burns(new MeshBasicMaterial({ map: sealLight(), transparent: true, depthWrite: false, opacity: 0 })),
    );
    this.engraving.position.z = 0.1;
    this.front.add(back, this.engraving);

    // The lid's outside faces away from its own front.
    const top = new Mesh(this.stub.geometry, new MeshLambertMaterial({ map, side: DoubleSide }));
    top.position.set(0, BOX.depth, -0.35);
    top.rotation.x = PI;
    lid.add(top);

    // Along the front of the lid and both its sides.
    const { width, height, depth } = BOX;
    this.rays = [width, depth, depth].map((span, i) => {
      const uniforms = { time: { value: 0 }, strength: { value: 0 }, span: { value: span } };
      const shape = new PlaneGeometry(span * 1.5, SMOKE).translate(0, SMOKE / 2, 0);
      const rays = new Mesh(shape, new ShaderMaterial({ ...RAYS, uniforms, transparent: true, depthWrite: false, side: DoubleSide }));
      rays.position.set([0, width / 2, -width / 2][i], height / 2, i ? 0 : depth / 2 + 0.15);
      rays.rotation.y = i ? PI / 2 : 0;
      return rays;
    });
    box.add(...this.rays);
    this.attach();
  }

  private attach() {
    this.box.add(this.front);
    this.front.position.set(0, BOX.height / 2, BOX.depth / 2 + 0.35);
    this.front.rotation.set(0, 0, 0);
    this.front.visible = true;
  }

  /** Whether it's keeping the box shut. */
  get isHolding() {
    return this.state !== "falling" && this.state !== "gone";
  }

  /** The torn half has burned up, so it can be mended. */
  get isGone() {
    return this.state === "gone";
  }

  private become(state: State) {
    this.state = state;
    this.since = 0;
  }

  /** Has no effect unless it's whole. */
  tear() {
    if (this.state === "whole") this.become("tearing");
  }

  /** Puts itself back together, out of thin air in front of the box. */
  mend() {
    this.become("mending");
    const { front, from } = this;
    this.attach();
    front.position.add(new Vector3(14, 26, 48));
    front.rotation.set(-0.5, 0.3, -0.5);
    from.position.copy(front.position);
    from.turn.copy(front.quaternion);
  }

  /** `offered`, from 0 to 1, is how far it's being held out to you. */
  step(frame: Frame, offered: number) {
    this.time += frame.dt;
    // With less motion, it skips to the end of whatever it's doing.
    this.since += frame.still ? MENDING : frame.dt;
    if (this.state !== "whole" && this.state !== "gone") frame.keepGoing();

    if (this.state === "mending") this.layDown();
    else if (this.state === "falling") this.drift(frame.dt);
    else if (this.isHolding) {
      // The corner lifts a little when it's offered.
      this.lift = frame.settle(this.lift, offered * (0.13 + 0.025 * Math.sin(this.time * 2.6)), 20, 0.001);
      // Slowly at first, then it goes.
      if (this.state === "tearing") this.rip = progress(this.since, 0, TEARING) ** 1.6;
    }
    if (this.isHolding) this.bend();
    this.shine(frame, offered);
    if (this.state === "tearing" && this.rip === 1) this.comeOff();
  }

  private comeOff() {
    // Hanging from its last corner, just as it was.
    const { front } = this;
    front.rotation.z = SWING;
    front.position.x += half * (1 - Math.cos(SWING));
    front.position.y -= half * Math.sin(SWING);
    this.table.attach(front);
    this.velocity.set(46, 60, 95);
    this.glow = 1.3;
    this.become("falling");
    this.onBreak();
  }

  /** It floats up to the box and lays itself down, and the tear closes. */
  private layDown() {
    const t = progress(this.since, 0, MENDING);
    const near = smooth(progress(t, 0, 0.55));
    const { front, from } = this;
    this.attach();
    front.position.lerpVectors(from.position, front.position, near);
    front.position.z += Math.sin(PI * near) * 28;
    front.quaternion.slerpQuaternions(from.turn, new Quaternion(), smooth(progress(t, 0, 0.5)));
    this.lift = 0.3 * (1 - smooth(progress(t, 0.4, 0.25)));
    this.rip = 1 - smooth(progress(t, 0.62, 0.28));
    // It burned up, so first it unburns.
    this.burnt.value = 1 - progress(t, 0, 0.5);
    if (t === 1) this.become("whole");
  }

  /** The light swells slowly and lingers, whatever sets it off. */
  private shine(frame: Frame, offered: number) {
    let lit = 0;
    if (this.state === "whole") lit = offered * (0.82 + 0.18 * Math.sin(this.time * 1.3));
    else if (this.state === "tearing") lit = 0.8 + this.rip * 0.6;
    else if (this.state === "mending") lit = 1.2 * Math.sin(PI * progress(this.since, 0, MENDING)) ** 0.7;
    if (frame.still) lit = 0;
    this.glow = frame.settle(this.glow, lit, lit > this.glow ? 3.2 : 1.5, 0.004);

    this.rays.forEach(({ material, scale }, i) => {
      material.uniforms.time.value = this.time;
      // The sides are seen nearly edge on, where the light adds up.
      material.uniforms.strength.value = this.glow * (i ? 0.13 : 1);
      // Once it's open, the light shoots up.
      scale.y = MathUtils.damp(scale.y, this.isHolding ? 1 + this.rip * 0.4 : 2.2, 4, frame.dt);
    });
    this.engraving.material.opacity = Math.min(1, this.glow);
  }

  /** Curls up its bottom edge, and swings it down from the tear as that crosses the fold. */
  private bend() {
    const peeled = smooth(Math.min(1, this.lift / 0.55)) * SEAL.front;
    const most = 2.6;
    const gapAt = (x: number) => MathUtils.clamp((this.rip * 1.15 - (x + half) / SEAL.width) * 7, 0, 1);
    // It turns around the point the tear has reached.
    const pivot = -half + this.rip * SEAL.width;
    const swing = SWING * this.rip;
    const [cos, sin] = [Math.cos(swing), Math.sin(swing)];

    this.paper.bend((x, rest) => {
      let y = rest - MathUtils.clamp(1 + rest / 5, 0, 1) * gapAt(x) * jagAt(x);
      let z = Math.max(0, pivot - x) * this.rip * 0.35;
      const under = peeled - (rest + SEAL.front);
      if (under > 0) {
        const angle = Math.min(under / CURL, most);
        const straight = under - angle * CURL;
        y = -SEAL.front + peeled - Math.sin(angle) * CURL - Math.cos(most) * straight;
        z += (1 - Math.cos(angle)) * CURL + Math.sin(most) * straight;
      }
      const across = x - pivot;
      return [pivot + across * cos - y * sin, across * sin + y * cos, z];
    });
    this.stub.bend((x, rest) => [x, rest + MathUtils.clamp(1 - rest / 5, 0, 1) * gapAt(x) * jagAt(x) * 0.7, 0]);
  }

  /** Off the box, fluttering down in flames. */
  private drift(dt: number) {
    const { front, velocity } = this;
    // It springs back to a gentle curve.
    this.lift = MathUtils.damp(this.lift, 0, 7, dt);
    const curl = MathUtils.lerp(0.03, 0.09, this.lift);
    this.paper.bend((x, rest) => {
      const along = rest + SEAL.front / 2;
      const angle = along * curl;
      const edge = MathUtils.clamp(1 + rest / 5, 0, 1) * jagAt(x);
      return [x, Math.sin(angle) / curl - SEAL.front / 2 - edge, (1 - Math.cos(angle)) / curl];
    });

    velocity.y = MathUtils.damp(velocity.y, -44, 2.6, dt);
    velocity.x = MathUtils.damp(velocity.x, Math.sin(this.since * 4) * 30, 3, dt);
    velocity.z = MathUtils.damp(velocity.z, 8, 2.5, dt);
    front.position.addScaledVector(velocity, dt);
    front.rotation.x = MathUtils.damp(front.rotation.x, -0.5, 1.6, dt) + Math.sin(this.since * 5) * 0.012;
    front.rotation.z += Math.cos(this.since * 4) * 0.7 * dt;
    // Gone before it lands.
    this.burnt.value = progress(this.since, 0.1, BURNING);
    if (this.burnt.value === 1) {
      front.visible = false;
      this.become("gone");
    }
  }
}
