// What makes the cards in deckBox3d fall: out of the box, and when their house is
// knocked over. Takes and gives millimeters, with the table at y = 0, but works in
// centimeters, which suits the solver better.
import { Body, Box, ContactMaterial, Material, Plane, Quaternion as Turn, Vec3, World } from "cannon-es";
import { MathUtils, Quaternion, Vector3, type Object3D } from "three";
import { BOX, CARD } from "./deckArt";
import { LID, TONGUE } from "./deckModel";

const STEP = 1 / 300;
// About half of real gravity. At full strength it's over too fast to enjoy.
const GRAVITY = 520;
/** Below this, in cm, a card is as good as on the table. */
const LANDING = 6;
const WALL = 5;

/** Cards leave the box this many at a time. They're too thin on their own, and would slip through each other. */
export const CARDS_PER_PACKET = 2;
const PACKET_THICKNESS = 0.8;
/** From one card in the box to the next, in mm. */
export const CARD_PITCH = 0.415;

/** What collides with what. */
const GROUP = { card: 1, box: 2, table: 4 };

const cm = (x: number, y: number, z: number) => new Vec3(x / 10, y / 10, z / 10);
const slab = (x: number, y: number, z: number) => new Box(cm(x / 2, y / 2, z / 2));
const tilted = (angle: number) => new Turn().setFromEuler(angle, 0, 0);
const up = new Vec3(0, 1, 0);
const outward = new Vec3(0, 0, 1);

type Placed = Pick<Object3D, "position" | "quaternion">;

/** Puts a body where something is on the table. */
function put(body: Body, { position, quaternion }: Placed) {
  body.position.set(position.x / 10, position.y / 10, position.z / 10);
  body.quaternion.set(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
}

/** Puts something on the table where a body is. */
function follow(thing: Placed, { position, quaternion }: Body) {
  thing.position.set(position.x * 10, position.y * 10, position.z * 10);
  thing.quaternion.set(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
}

/** Cards falling onto a table, where they end up lying flat and not too far away. */
abstract class Falling {
  protected world = new World({ gravity: new Vec3(0, -GRAVITY, 0) });
  protected bodies: Body[] = [];
  private card = new Material();
  private leftover = 0;

  /** `reach` is how far cards may slide from the middle before the table brings them back, in cm. */
  constructor(private reach: { x: number; z: number }) {
    Object.assign(this.world.solver, { iterations: 24, tolerance: 1e-4 });
    this.cardsTouching(this.card, 0.015);
    const felt = new Material();
    this.cardsTouching(felt, 0.25, 0.08);
    const table = new Body({ mass: 0, material: felt, collisionFilterGroup: GROUP.table, collisionFilterMask: GROUP.card });
    table.addShape(new Plane());
    table.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(table);
  }

  protected cardsTouching(other: Material, friction: number, restitution = 0) {
    this.world.addContactMaterial(new ContactMaterial(this.card, other, { friction, restitution }));
  }

  protected makeCard(thickness: number, collidesWith: number) {
    const body = new Body({
      mass: 1,
      material: this.card,
      linearDamping: 0.12,
      angularDamping: 0.35,
      collisionFilterGroup: GROUP.card,
      collisionFilterMask: collidesWith,
    });
    body.addShape(slab(CARD.width, CARD.height, thickness));
    return body;
  }

  protected release(body: Body, from: Placed) {
    put(body, from);
    body.velocity.setZero();
    body.angularVelocity.setZero();
    this.world.addBody(body);
  }

  protected restart() {
    this.leftover = 0;
  }

  stop() {
    for (const body of this.bodies) this.world.removeBody(body);
  }

  /** Runs for as much of `dt` as it can in whole steps, and returns how long that was. `prepare` is told first. */
  protected run(dt: number, prepare?: (time: number) => void) {
    this.leftover = Math.min(this.leftover + dt, 0.05);
    const steps = Math.floor(this.leftover / STEP);
    this.leftover -= steps * STEP;
    if (!steps) return 0;
    prepare?.(steps * STEP);
    for (let i = 0; i < steps; i++) {
      for (const body of this.bodies) {
        this.push(body);
        if (body.position.y < LANDING) this.gather(body);
      }
      this.world.step(STEP);
    }
    return steps * STEP;
  }

  /** Whatever else moves a card, besides gravity. */
  protected abstract push(body: Body): void;

  /** Keeps cards from sliding away across the page, as if the table were a shallow dish. */
  private gather({ position, velocity, force }: Body) {
    const past = (at: number, limit: number) => Math.sign(at) * Math.max(0, Math.abs(at) - limit);
    const [dx, dz] = [past(position.x, this.reach.x), past(position.z - 0.2, this.reach.z)];
    if (dx) force.x -= dx * 300 + velocity.x * 22;
    if (dz) force.z -= dz * 260 + velocity.z * 14;
  }

  /** Tips over a card that has landed on its edge. `way` is where its top should go. */
  protected topple(body: Body, way: Vec3) {
    const upright = 1 - Math.abs(body.quaternion.vmult(outward).y);
    if (upright < 0.25 || body.position.y > LANDING) return;
    const end = body.quaternion.vmult(up);
    const top = end.scale(end.y > 0 ? 3 : -3);
    const length = Math.hypot(way.x, way.z) || 1;
    body.applyForce(new Vec3(way.x, 0, way.z).scale(260 / length), top);
  }
}

/** The cards sliding out of the open box into a pile. */
export class Spill extends Falling {
  private box: Body;

  constructor(count: number) {
    super({ x: 1.5, z: 1 });
    // The solver adds friction at every point of contact however lightly things
    // touch, so a packed deck would jam. `hold` does it instead.
    const board = new Material();
    this.cardsTouching(board, 0);

    const { width: w, height: h, depth: d } = BOX;
    this.box = new Body({
      type: Body.KINEMATIC,
      material: board,
      collisionFilterGroup: GROUP.box,
      collisionFilterMask: GROUP.card,
    });
    const wall = (x: number, y: number, z: number, at: Vec3, turn?: Turn) => this.box.addShape(slab(x, y, z), at, turn);
    wall(w + 2 * WALL, h, WALL, cm(0, 0, (d + WALL) / 2));
    wall(w + 2 * WALL, h, WALL, cm(0, 0, -(d + WALL) / 2));
    wall(WALL, h, d, cm((w + WALL) / 2, 0, 0));
    wall(WALL, h, d, cm(-(w + WALL) / 2, 0, 0));
    wall(w, WALL, d, cm(0, -(h + WALL) / 2, 0));
    // The lid stands up from the back edge, and the tongue from the lid. Both
    // are thick on the far side only.
    let hinge = new Vec3(0, h / 20, -d / 20);
    for (const [angle, length] of [
      [LID.open, LID.length],
      [TONGUE.open, TONGUE.length],
    ]) {
      const turn = tilted(angle);
      wall(w, length, WALL, hinge.vadd(turn.vmult(cm(0, length / 2, -WALL / 2))), turn);
      hinge = hinge.vadd(turn.vmult(cm(0, length, 0)));
    }
    this.world.addBody(this.box);

    const packets = Math.ceil(count / CARDS_PER_PACKET);
    this.bodies = Array.from({ length: packets }, () => this.makeCard(PACKET_THICKNESS, GROUP.card | GROUP.box | GROUP.table));
  }

  /** Hands the cards over to gravity from where they are in the box. */
  start(box: Object3D, cards: Object3D[]) {
    this.restart();
    put(this.box, box);
    this.bodies.forEach((body, i) => {
      const packet = cards.slice(i * CARDS_PER_PACKET, (i + 1) * CARDS_PER_PACKET);
      const position = packet.reduce((sum, card) => sum.add(card.position), new Vector3()).divideScalar(packet.length);
      this.release(body, { position, quaternion: packet[0].quaternion });
    });
  }

  /** Moves the box to where it is now over `dt` seconds, and the cards with it. */
  step(dt: number, box: Object3D, cards: Object3D[]) {
    if (!this.run(dt, (time) => this.swing(box, time))) return;
    put(this.box, box);
    cards.forEach((card, i) => {
      follow(card, this.bodies[Math.floor(i / CARDS_PER_PACKET)]);
      const fromMiddle = (i % CARDS_PER_PACKET) - (CARDS_PER_PACKET - 1) / 2;
      card.position.add(new Vector3(0, 0, fromMiddle * CARD_PITCH).applyQuaternion(card.quaternion));
      this.keepIn(box, card, i / (cards.length - 1));
    });
  }

  /** The box carries the cards by moving at a speed, not by jumping. */
  private swing(box: Object3D, time: number) {
    const { position, quaternion } = this.box;
    this.box.velocity.set(
      (box.position.x / 10 - position.x) / time,
      (box.position.y / 10 - position.y) / time,
      (box.position.z / 10 - position.z) / time,
    );
    const from = new Quaternion(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
    const change = box.quaternion.clone().multiply(from.invert());
    if (change.w < 0) change.set(-change.x, -change.y, -change.z, -change.w);
    const angle = 2 * Math.acos(Math.min(1, change.w));
    const axis = new Vector3(change.x, change.y, change.z).normalize().multiplyScalar(angle / time);
    this.box.angularVelocity.set(axis.x, axis.y, axis.z);
  }

  protected push(body: Body) {
    this.hold(body);
    // Away from the lid, in case it's leaning on that.
    const pastLid = this.box.pointToLocalFrame(body.position).y > BOX.height / 20 + 2.5;
    if (pastLid) this.topple(body, this.box.quaternion.vmult(outward));
  }

  /**
   * The snug fit of the box. A card stays put until the box is tipped far enough
   * for its weight to win, and the back ones grip more, so they slip out one
   * after another instead of all at once.
   */
  private hold(body: Body) {
    const at = this.box.pointToLocalFrame(body.position);
    const [halfBox, halfCard] = [BOX.height / 20, CARD.height / 20];
    if (Math.abs(at.x) > BOX.width / 20 || Math.abs(at.z) > BOX.depth / 20) return;
    const covered = Math.min(1, (halfBox - at.y + halfCard) / (2 * halfCard));
    if (covered <= 0 || at.y < -halfBox) return;

    const along = this.box.quaternion.vmult(new Vec3(0, 1, 0));
    const sliding = body.velocity.vsub(this.box.getVelocityAtWorldPoint(body.position, new Vec3())).dot(along);
    const order = this.bodies.length - 1 - this.bodies.indexOf(body);
    const grip = GRAVITY * covered * (0.42 + (order / this.bodies.length) * 0.27) * (Math.abs(sliding) > 2 ? 0.72 : 1);
    // Just enough to stop it, up to all the grip there is.
    const needed = -sliding / STEP / 2 + GRAVITY * along.y;
    body.applyForce(along.scale(Math.max(-grip, Math.min(grip, needed))));
  }

  /**
   * When the box is swung around, the solver lets cards sink into its walls a
   * little. This hides that. `order` is from 0 at the back to 1 at the front.
   */
  private keepIn(box: Object3D, card: Object3D, order: number) {
    const inverse = box.quaternion.clone().invert();
    const at = card.position.clone().sub(box.position).applyQuaternion(inverse);
    const [x, y, z] = [BOX.width / 2, BOX.height / 2, BOX.depth / 2];
    if (Math.abs(at.x) > x || Math.abs(at.z) > z + 4 || at.y < -y || at.y > y + CARD.height / 2) return;

    // It's too snug to lean until it's nearly half out.
    card.quaternion.slerp(box.quaternion, MathUtils.clamp((y - at.y) / 12, 0, 1));
    // Still in order, so they don't flicker through each other.
    const spread = 2;
    const room = z - 0.6;
    if (at.y < y) {
      at.z = MathUtils.clamp(at.z, order * spread - room, room - (1 - order) * spread);
      at.x = MathUtils.clamp(at.x, CARD.width / 2 - x, x - CARD.width / 2);
      at.y = Math.max(CARD.height / 2 - y, at.y);
    }

    // Then whatever lean it has left can't take its lower end through a wall.
    const end = new Vector3(0, -CARD.height / 2, 0).applyQuaternion(card.quaternion).applyQuaternion(inverse);
    if (at.y + end.y < y) at.z = MathUtils.clamp(at.z + end.z, -room, room) - end.z;
    card.position.copy(at.applyQuaternion(box.quaternion).add(box.position));
  }
}

/**
 * The house coming down. It's too well braced to fall nicely, so once it's
 * knocked over the cards only meet the table, each with a little tumble of its own.
 */
export class Collapse extends Falling {
  /** Which card each body is. */
  private order: number[] = [];

  constructor(count: number) {
    super({ x: 9, z: 5 });
    // Each is a little thicker than the last, which keeps them apart in the pile.
    this.bodies = Array.from({ length: count }, (_, i) => this.makeCard(0.8 + i * 0.4, GROUP.table));
  }

  start(cards: Object3D[]) {
    this.restart();
    // What's lowest lands first, at the bottom of the pile.
    this.order = cards.map((_, i) => i).sort((a, b) => cards[a].position.y - cards[b].position.y);
    const some = (most: number) => most * (2 * Math.random() - 1);
    this.bodies.forEach((body, i) => {
      this.release(body, cards[this.order[i]]);
      body.velocity.set(some(26), Math.random() * 30, some(20));
      body.angularVelocity.set(some(5), some(2.5), some(5));
    });
  }

  /** Hits a card at a point, in mm, hard enough to send it off at `speed`, in cm/s. It jolts the ones nearby too. */
  hit(index: number, point: Vector3, direction: Vector3, speed: number) {
    const at = cm(point.x, point.y, point.z);
    const way = new Vec3(direction.x, direction.y, direction.z);
    this.bodies.forEach((body, i) => {
      if (this.order[i] === index) body.applyImpulse(way.scale(speed), at.vsub(body.position).scale(0.5));
      else body.applyImpulse(way.scale(speed * 0.65 * Math.exp(-body.position.distanceTo(at) / 14)));
      // Glancing blows would set it spinning like a propeller.
      const spin = body.angularVelocity.length();
      if (spin > 14) body.angularVelocity.scale(14 / spin, body.angularVelocity);
    });
  }

  step(dt: number, cards: Object3D[]) {
    if (this.run(dt)) this.order.forEach((index, i) => follow(cards[index], this.bodies[i]));
  }

  protected push(body: Body) {
    // The way it's already leaning, or it would only stand up straighter.
    const face = body.quaternion.vmult(outward);
    this.topple(body, face.y > 0 ? face.negate() : face);
  }
}
