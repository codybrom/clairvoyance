// The deck in DeckBox as a real object, standing on a table. Touch it and its seal
// tears; turn it over, or click it, and the cards fall out. Then they build a
// house for you to knock down, shuffle themselves, and the box seals itself again.
// Everything on the table is in millimeters, with the table at y = 0.
import { Group, MathUtils, Quaternion, Vector3, type Raycaster } from "three";
import { BOX, CARD, type Face, type Pillar } from "./deckArt";
import { Lid } from "./deckLid";
import { Magic, RELEASE_TIME } from "./deckMagic";
import { CORNERS, buildBox, buildCards, buildShadow } from "./deckModel";
import { smooth, type Frame } from "./motion";
import { CARDS_PER_PACKET, CARD_PITCH, Collapse, Spill } from "./deckPhysics";
import { Seal } from "./deckSeal";
import { SQUARING_HEIGHT, BUILT_AFTER, DECK_SIZE, HOUSE_HEIGHT, SHUFFLE_TIME, poseInHouse, poseFloatingBack, planHouse, poseInShuffle, type Place } from "./deckTricks";
import { Turning, type Facing } from "./deckTurning";
import { View } from "./deckView";
import { Visitor, type Travel } from "./deckVisitor";

const { PI } = Math;
const rad = MathUtils.degToRad;
// DeckBox draws the box from this same angle until this loads, so they have to match.
/** Upright, and turned enough to show its side, like a book. */
const AT_REST: Facing = { tip: 0, heading: rad(-24) };
/** Tipped toward you, to show the seal. */
const OFFERED: Facing = { tip: rad(30), heading: rad(-9) };
/** How far down you're looking at the table. */
const VIEW = rad(20);

/** How high the box is held, in mm, so a card can drop out from under it. */
const HELD = 66;
/** How high it floats while it waits for its cards to come back. */
const HOVER = 24;
/** Where the box waits while its cards are up to something. */
const ASIDE = { x: -115, z: -170 };

/** How long after the seal breaks the box is upright and open, and the cards can come out, in seconds. */
const OPENED = 1;
/** How long the house stands, in seconds, if nobody knocks it over. */
const STANDS_FOR = 20;
/** How long the cards lie where they fell, in ms: after the house, or out of the box if it's still held. */
const AFTERMATH_MS = 2400;
const LEFT_LYING_MS = 3200;

interface Card {
  group: Group;
  /** 0 for the first of its kind. */
  copy: number;
  /** How far it has risen out of the box, in mm. */
  rise: number;
  /** Where it was when the cards last started something. */
  from: Place;
  /** Its spot in the house. */
  slot: number;
  /** On its way back into the box, and how far along it is. Below 0, it's waiting its turn. */
  returning: { progress: number; fromTable: boolean } | null;
}

/** What's going on, worked out once for each frame. */
interface Situation {
  /** Some of the cards are on the table, and the box is still held. */
  isSpilled: boolean;
  /** How long it's been left alone, in ms. */
  alone: number;
  shouldTidyUp: boolean;
}

class Deck {
  private table = new Group();
  private box: Group;
  private cards: Card[];
  private groups: Group[];
  private shadow = buildShadow();
  /** Under the house, and the heap it falls into. */
  private pool = buildShadow();
  private house = planHouse();

  private view: View;
  private visitor: Visitor;
  private turning = new Turning(AT_REST);
  private lid: Lid;
  private seal: Seal;
  private magic: Magic;
  private spill = new Spill(DECK_SIZE);
  private collapse = new Collapse(DECK_SIZE);

  /**
   * What the cards are doing. In the deck, the box has them. Then they spill,
   * build a house, tumble when it's knocked over, and shuffle back into the deck.
   */
  private act: "deck" | "spill" | "house" | "tumble" | "shuffle" = "deck";
  /** Seconds since that began, and since the seal broke. */
  private clock = 0;
  private sinceBreak = Infinity;
  /** When the last card left the box, and when one was last hit, in ms. */
  private emptiedAt = Infinity;
  private hitAt = 0;

  /** The cards have been asked for, so it tips itself over as soon as it can. */
  private isPouring = false;
  /** Something inside is pushing at the lid. */
  private isStraining = false;
  /** Seconds left of shaking. */
  private rattle = 0;
  /** How far along it is in holding out the seal, from 0 to 1. */
  private offer = 0;
  /** How high the box is off the table. */
  private gap = 0;
  private zoom = 1;

  constructor(
    private stage: HTMLElement,
    pillars: Pillar[],
    faces: Face[],
  ) {
    const { box, lid, tongue } = buildBox(pillars);
    this.box = box;
    this.lid = new Lid(lid, tongue);
    this.cards = buildCards(faces, pillars, DECK_SIZE).map((card, slot) => ({
      ...card,
      rise: 0,
      from: { position: new Vector3(), turn: new Quaternion() },
      slot,
      returning: null,
    }));
    this.groups = this.cards.map(({ group }) => group);
    this.pool.material.opacity = 0;
    this.pool.scale.set(3.2, 2, 1);

    const { table } = this;
    table.rotation.x = VIEW;
    this.magic = new Magic(pillars, new Quaternion().setFromEuler(table.rotation).invert());
    this.seal = new Seal(box, lid, table, () => this.burstOpen());
    table.add(this.shadow, this.pool, this.magic.group, box, ...this.groups);

    this.view = new View(stage, table, (frame) => this.step(frame));
    this.visitor = new Visitor(stage, {
      isPlaying: () => this.isPerforming,
      poke: (event) => this.poke(event),
      swipe: (event, travel) => this.swipe(event, travel),
      grab: () => this.turning.stop(),
      turn: (travel, seconds) => this.turn(travel, seconds),
      letGo: (wasStill) => {
        if (wasStill || this.view.prefersStill) this.turning.stop();
      },
      choose: (byKey) => this.choose(byKey),
      arrow: (way) => this.arrow(way),
      noticed: () => this.view.wake(),
    });
  }

  open() {
    this.view.open();
    this.stage.classList.add("is-3d");
    this.tease();
  }

  // ---- What the visitor does.

  /** The seal is broken, and the box has had time to stand up and open. */
  private get isOpened() {
    return !this.seal.isHolding && this.sinceBreak > OPENED;
  }

  /** The cards are out of the box, and moving by themselves. */
  private get isPerforming() {
    return this.act === "house" || this.act === "tumble" || this.act === "shuffle";
  }

  /** The cards have the table, and the box is out of the way. */
  private get isHouseOut() {
    return this.act === "house" || this.act === "tumble";
  }

  private get isInUse() {
    return this.visitor.isHere || this.isPouring;
  }

  private turn(travel: Travel, seconds: number) {
    const perPixel = PI / (this.stage.offsetWidth * 1.15);
    const by = { tip: travel.y * perPixel, heading: travel.x * perPixel };
    this.turning.by(by);
    this.turning.spinAt({ tip: by.tip / seconds, heading: by.heading / seconds }, 0.5);
  }

  private choose(byKey: boolean) {
    if (this.act === "deck" || this.act === "spill") {
      this.isPouring = true;
      this.turning.stop();
    } else if (byKey && this.act === "house") this.knockBottom(new Vector3(0, 0.1, -1));
  }

  private arrow({ x, y }: Travel) {
    if (this.act === "house") this.knockBottom(new Vector3(x, 0.1, y || -0.3));
    else if (this.isPerforming) return;
    else if (this.view.prefersStill) this.turning.by({ tip: y * 0.35, heading: x * 0.35 });
    else this.turning.push({ tip: y * 2, heading: x * 2 });
  }

  /** Knocks the card under the pointer away from you, or the closest one. */
  private poke(event: PointerEvent) {
    if (!this.isHouseOut) return;
    const ray = this.view.aim(event);
    const { index, point } = this.cardAt(ray) ?? this.cardNear(ray);
    this.knock(index, point, new Vector3(MathUtils.clamp(-point.x / 90, -0.6, 0.6), 0.12, -1), 150);
  }

  /** Knocks the card under the pointer along with it. */
  private swipe(event: PointerEvent, travel: Travel) {
    const isStanding = this.act === "house" && this.clock > BUILT_AFTER + 0.4;
    if (!isStanding && this.act !== "tumble") return;
    const found = this.cardAt(this.view.aim(event));
    if (found) this.knock(found.index, found.point, new Vector3(travel.x * 0.08, 0.12 - travel.y * 0.08, -0.35), isStanding ? 110 : 45);
  }

  private cardAt(ray: Raycaster) {
    const [found] = ray.intersectObjects(this.groups);
    if (!found) return null;
    return { index: this.groups.findIndex((group) => group === found.object.parent), point: this.table.worldToLocal(found.point.clone()) };
  }

  private cardNear({ ray }: Raycaster) {
    const gaps = this.groups.map((group) => ray.distanceToPoint(group.getWorldPosition(new Vector3())));
    const index = gaps.indexOf(Math.min(...gaps));
    return { index, point: this.groups[index].position.clone() };
  }

  private knockBottom(way: Vector3) {
    const index = this.cards.findIndex(({ slot }) => slot === 0);
    this.knock(index, this.groups[index].position, way, 150);
  }

  private knock(index: number, point: Vector3, way: Vector3, speed: number) {
    if (this.act === "house") {
      this.begin("tumble");
      this.collapse.start(this.groups);
    }
    this.collapse.hit(index, point, way.normalize(), speed);
    this.hitAt = performance.now();
  }

  // ---- What the deck does.

  private begin(next: Deck["act"]) {
    if (this.act === "house") this.magic.summoning.end();
    if (next === "house") this.magic.summoning.begin();
    this.act = next;
    this.clock = 0;
    this.rememberPlaces();
  }

  private rememberPlaces() {
    for (const { group, from } of this.cards) {
      from.position.copy(group.position);
      from.turn.copy(group.quaternion);
    }
  }

  /** The seal is torn through, and out it all comes. */
  private burstOpen() {
    this.sinceBreak = 0;
    this.turning.stop();
    this.visitor.keepWaiting();
    if (this.view.prefersStill) return;
    this.rattle = 0.3;
    this.magic.release.begin(new Vector3(0, BOX.height / 2, 0).applyMatrix4(this.box.matrix));
  }

  /**
   * Every so often something in the box tries the lid, and light gets out around
   * the seal. It gives up after three tries, or once it's been touched.
   */
  private async tease() {
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
    const isOver = () => this.visitor.hasTouched || this.isInUse || this.view.prefersStill || !this.seal.isHolding;
    await wait(1600);
    for (let tries = 0; tries < 3 && !isOver(); tries++) {
      this.rattle = 0.38;
      this.view.wake();
      await wait(420);
      for (const ms of [160, 160, 900]) {
        this.isStraining = !isOver();
        this.view.wake();
        await wait(ms);
        this.isStraining = false;
        this.view.wake();
        await wait(120);
      }
      await wait(6500);
    }
  }

  // ---- One frame of it.

  private step(frame: Frame) {
    this.clock += frame.dt;
    this.sinceBreak += frame.dt;
    const situation = this.look(frame);
    this.offerSeal(frame);
    this.seal.step(frame, Math.max(this.offer, this.isStraining ? 0.7 : 0));
    this.magic.sparkSize = this.view.sparkSize;
    this.magic.step(frame);
    this.turnBox(frame, situation);
    this.placeBox(frame, situation);
    this.zoomToFit(frame);
    this.moveLid(frame, situation);
    if (this.isPerforming) this.perform(frame);
    else if (this.act === "spill") this.spillCards(frame, situation);
    else this.keepCards(frame);
  }

  private look({ now }: Frame): Situation {
    const { visitor } = this;
    const isSpilled = this.act === "spill" && this.cards.some((card) => !this.isInside(card));
    const alone = now - visitor.waitingSince;
    // With cards on the table it tidies up even while you're still pointing at it.
    const isLeft = isSpilled ? alone > LEFT_LYING_MS : !this.isInUse && alone > visitor.patienceMs;
    return { isSpilled, alone, shouldTidyUp: this.isPerforming || (isLeft && !visitor.isDragging) };
  }

  /** Sealed, it holds the seal out to you, which then tears. Once it has, the box stands back up. */
  private offerSeal(frame: Frame) {
    const { seal, turning, visitor } = this;
    const isOffering = seal.isHolding && this.isInUse && !visitor.isDragging && !visitor.hasJustSteered(frame.now);
    const isRising = !seal.isHolding && this.sinceBreak < OPENED && !visitor.isDragging;
    if (isOffering || isRising) {
      turning.stop();
      turning.toward(frame, isOffering ? OFFERED : AT_REST, 7);
    }
    this.offer = frame.settle(this.offer, isOffering ? 1 : 0, 6, 0.005);
    // You get a look at it first, unless you've asked for the cards.
    if (this.offer > (this.isPouring ? 0.6 : 0.97)) seal.tear();
    // It's about to be offered.
    if (seal.isHolding && this.isInUse && !visitor.isDragging) frame.keepGoing();
  }

  private turnBox(frame: Frame, { isSpilled, alone, shouldTidyUp }: Situation) {
    const { box, turning, visitor, isOpened } = this;
    // Without motion, opening it is all there is to see.
    const isDone = frame.still && !this.seal.isHolding;
    if (visitor.isDragging || this.isPerforming || isDone) this.isPouring = false;

    if (visitor.isDragging) frame.keepGoing();
    else if (this.isPouring && isOpened && !(isSpilled && alone > LEFT_LYING_MS)) {
      visitor.keepWaiting();
      if (this.lid.isOpen) turning.pourOut(frame);
      else frame.keepGoing();
    } else if (turning.coast(frame)) {
      // Nothing else to do until it slows down.
    } else if (shouldTidyUp) turning.toward(frame, AT_REST, 4);
    else if (isSpilled || !this.isInUse) frame.keepGoing(); // until it's been alone long enough to tidy up

    turning.step(frame);
    box.rotation.set(turning.held.tip, turning.held.heading, 0);
    if (this.rattle > 0) {
      this.rattle = Math.max(0, this.rattle - frame.dt);
      box.rotation.z = Math.sin(this.rattle * 50) * 0.022;
      frame.keepGoing();
    }
  }

  /** How far the highest or lowest corner is from the middle of the box, as it's turned now. */
  private reach(pick: (...heights: number[]) => number) {
    return pick(...CORNERS.map((corner) => corner.clone().applyQuaternion(this.box.quaternion).y));
  }

  /** Upright it stands on the table. Tipped, it's picked up. */
  private placeBox(frame: Frame, { isSpilled }: Situation) {
    const { box, shadow, pool, turning } = this;
    const tipped = smooth(MathUtils.clamp((1 - Math.cos(turning.held.tip)) / 1.2, 0, 1));
    const isFloating = isSpilled || this.isRefilling || this.act === "shuffle";
    this.gap = frame.settle(this.gap, Math.max(tipped * HELD, isFloating ? HOVER : 0, this.offer * 16), 9, 0.05);
    const spot = this.isHouseOut ? ASIDE : { x: 0, z: 0 };
    box.position.x = frame.settle(box.position.x, spot.x, 5, 0.05);
    box.position.z = frame.settle(box.position.z, spot.z, 5, 0.05);
    box.position.y = this.gap - this.reach(Math.min);
    box.updateMatrix();

    shadow.position.set(box.position.x, 0.1, box.position.z);
    shadow.rotation.y = turning.held.heading;
    shadow.material.opacity = 1 - 0.75 * Math.min(1, this.gap / HELD);
    pool.material.opacity = frame.settle(pool.material.opacity, this.isHouseOut ? 0.8 : 0, 4, 0.005);
  }

  /** Steps back when there's more to see. */
  private zoomToFit(frame: Frame) {
    const { act, view, table } = this;
    const isBursting = !frame.still && !this.seal.isHolding && this.sinceBreak < RELEASE_TIME - 0.6;
    let top = this.box.position.y + this.reach(Math.max);
    let margin = 6;
    if (isBursting) [top, margin] = [BOX.height + 128, 0];
    else if (this.isHouseOut) [top, margin] = [HOUSE_HEIGHT, 14];
    else if (act === "shuffle" && this.clock < SHUFFLE_TIME - 0.3) [top, margin] = [HOVER + BOX.height + SQUARING_HEIGHT + 20, 0];

    const fit = view.headroom / (top * Math.cos(VIEW) + margin);
    const rate = this.visitor.isDragging ? 16 : this.isPerforming ? 3.5 : 6;
    this.zoom = frame.settle(this.zoom, Math.min(1 + this.offer * 0.1, fit), rate, 0.0005);
    table.scale.setScalar(view.scale * this.zoom);
    table.updateMatrixWorld();
  }

  private moveLid(frame: Frame, { shouldTidyUp }: Situation) {
    const { lid, seal, visitor } = this;
    const isCardOut = this.act !== "deck" || this.isRefilling;
    const wantsOpen = this.isInUse || isCardOut || (!shouldTidyUp && visitor.hasTouched);
    // Held out, the lid flutters against the seal.
    const isStraining = this.isStraining || (this.offer > 0.5 && Math.sin(frame.now / 90) > 0.2);
    if (seal.isHolding) lid.pose = isStraining ? "strained" : "shut";
    else lid.pose = wantsOpen ? "open" : "shut";
    const isBlocked = this.cards.some(({ rise }) => rise >= 6);
    lid.step(frame, isBlocked, this.sinceBreak < 0.5);

    if (seal.isHolding || lid.pose === "open") return;
    // Shut, it can be sealed again once the magic's over.
    frame.keepGoing();
    if (!seal.isGone || !lid.isShut || this.sinceBreak <= RELEASE_TIME) return;
    this.offer = 0;
    seal.mend();
  }

  // ---- The cards.

  /** Some of the cards are floating back into the box. */
  private get isRefilling() {
    return this.cards.some(({ returning }) => returning?.fromTable);
  }

  private packetsInFront(i: number) {
    return Math.floor((this.cards.length - 1 - i) / CARDS_PER_PACKET);
  }

  /** How far a card sticks out when the lid is open. Packets rise together, or you'd only see the cards' outlines. */
  private openRise(i: number) {
    return 18 + this.packetsInFront(i) * 0.7;
  }

  /** Where a card goes in the box, `out` mm above where it sits. */
  private seat(i: number, out: number) {
    const fromMiddle = i - (this.cards.length - 1) / 2;
    return new Vector3(0, (CARD.height - BOX.height) / 2 + 0.6 + out, fromMiddle * CARD_PITCH).applyMatrix4(this.box.matrix);
  }

  private isInside({ group }: Card) {
    const at = this.box.worldToLocal(this.table.localToWorld(group.position.clone()));
    return Math.abs(at.x) < BOX.width / 2 && Math.abs(at.z) < BOX.depth / 2 && Math.abs(at.y) < BOX.height / 2;
  }

  /** In the box, or on their way back into it. Once it's tipped, they start to fall. */
  private keepCards(frame: Frame) {
    this.cards.forEach((card, i) => {
      if (card.returning) this.bringBack(frame, card, i);
      else this.holdInBox(frame, card, i);
    });
    const canFall = this.isOpened && this.lid.isOpen && this.turning.isTippedOver;
    if (!canFall || this.cards.some(({ returning }) => returning)) return;
    this.begin("spill");
    this.emptiedAt = Infinity;
    this.spill.start(this.box, this.groups);
    frame.keepGoing();
  }

  private holdInBox(frame: Frame, card: Card, i: number) {
    if (this.lid.pose !== "open") card.rise = frame.settle(card.rise, 0, 16);
    else if (this.lid.isOpen) {
      // They jump when it bursts open, the front ones first.
      const jump = this.sinceBreak < 0.35 && !frame.still ? 24 : 0;
      card.rise = frame.settle(card.rise, this.openRise(i) + jump, 9 - this.packetsInFront(i) * 0.13);
    }
    card.group.position.copy(this.seat(i, card.rise));
    card.group.quaternion.copy(this.box.quaternion);
  }

  private bringBack(frame: Frame, card: Card, i: number) {
    const { group, from } = card;
    const returning = card.returning!;
    frame.keepGoing();
    card.rise = this.openRise(i);
    returning.progress += frame.dt / (returning.fromTable ? 0.85 : 0.35);
    const t = frame.still ? 1 : MathUtils.clamp(returning.progress, 0, 1);
    if (returning.fromTable) poseFloatingBack(group, from, t, this.box, card.rise, (out) => this.seat(i, out));
    else {
      group.position.lerpVectors(from.position, this.seat(i, card.rise), smooth(t));
      group.quaternion.slerpQuaternions(from.turn, this.box.quaternion, smooth(t));
    }
    if (t < 1) return;
    card.returning = null;
    if (!this.isInUse) this.visitor.keepWaiting();
  }

  /** Falling out of the box. Once they all have, they build the house, unless the box is stood up again first. */
  private spillCards(frame: Frame, { isSpilled, alone, shouldTidyUp }: Situation) {
    frame.keepGoing();
    this.spill.step(frame.dt, this.box, this.groups);
    if (this.cards.some((card) => this.isInside(card))) this.emptiedAt = Infinity;
    else this.emptiedAt = Math.min(this.emptiedAt, frame.now);

    if (frame.now - this.emptiedAt > 1300 && !frame.still) {
      this.spill.stop();
      this.visitor.takeBox();
      this.turning.stop();
      this.deal();
      this.begin("house");
      return;
    }
    // Any that are out have to wait for the box to stand up.
    const canReturn = isSpilled ? this.turning.isUpright && shouldTidyUp : !this.turning.isTippedOver && alone > 500;
    if (canReturn && !this.visitor.isDragging) {
      this.spill.stop();
      this.begin("deck");
      let waiting = 0;
      for (const card of this.cards) {
        const fromTable = !this.isInside(card);
        card.returning = { fromTable, progress: fromTable ? -0.055 * waiting++ : 0 };
      }
    }
  }

  /** Gives each card a spot in the house, different every time. The ones you see best are all different cards. */
  private deal() {
    const mixed = <T>(items: T[]) =>
      items
        .map((item) => ({ item, at: Math.random() }))
        .sort((a, b) => a.at - b.at)
        .map(({ item }) => item);
    const slots = mixed(this.house.map((_, i) => i)).sort((a, b) => Number(this.house[b].shown) - Number(this.house[a].shown));
    const cards = mixed(this.cards).sort((a, b) => a.copy - b.copy);
    cards.forEach((card, i) => (card.slot = slots[i]));
  }

  /** What the cards do by themselves. */
  private perform(frame: Frame) {
    frame.keepGoing();
    if (frame.still) {
      // They've just asked for less motion, so it all goes straight back.
      this.collapse.stop();
      this.begin("deck");
    } else if (this.act === "house") {
      // Back and forth, so you never see it edge on.
      const turned = -0.55 * Math.cos(this.clock * 0.5);
      for (const { group, from, slot } of this.cards) poseInHouse(group, from, this.house[slot], slot, this.clock, turned);
      if (this.clock > BUILT_AFTER + STANDS_FOR) this.begin("shuffle");
    } else if (this.act === "tumble") {
      this.collapse.step(frame.dt, this.groups);
      if (frame.now - this.hitAt > AFTERMATH_MS) {
        this.collapse.stop();
        this.begin("shuffle");
      }
    } else {
      this.cards.forEach((card, i) => {
        card.rise = this.openRise(i);
        poseInShuffle(card.group, card.from, i, this.clock, this.box, card.rise, (out) => this.seat(i, out));
      });
      if (this.clock > SHUFFLE_TIME) {
        this.begin("deck");
        this.visitor.keepWaiting();
      }
    }
  }
}

export async function openDeck(stage: HTMLElement, pillars: Pillar[], faces: Face[]) {
  // The cards are printed with it, so it has to be there first.
  // If it can't be had, they're printed in the next best thing.
  await document.fonts.load("500 40px Allo").catch(() => {});
  new Deck(stage, pillars, faces).open();
}
