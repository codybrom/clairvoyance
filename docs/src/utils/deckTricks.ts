// What the cards in deckBox3d do by themselves once they're out: build a house,
// riffle together over the box, and float back into it. In millimeters, like
// everything on the table.
import { MathUtils, Matrix4, Quaternion, Vector3, type Object3D } from "three";
import { CARD } from "./deckArt";
import { progress, smooth } from "./motion";

export interface Place {
  position: Vector3;
  turn: Quaternion;
}

/** Gives a card's place in the box, pulled out by some amount. */
type Seat = (out: number) => Vector3;

const { PI } = Math;

const LEAN = MathUtils.degToRad(18);
const RISE = CARD.height * Math.cos(LEAN);
const REACH = CARD.height * Math.sin(LEAN);
/** Between the tops of neighboring pairs. */
const SPACING = 2 * REACH + 3;
const STORY = RISE + 3.2;

/** Turns a card so its long side runs along `up` and its face looks along `out`. */
function facing(up: Vector3, out: Vector3) {
  const across = new Vector3().crossVectors(up, out);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, up, out));
}

const STORIES = 5;
/** A house this tall takes every card, with none left over. */
export const DECK_SIZE = (STORIES * (3 * STORIES + 1)) / 2;
export const HOUSE_HEIGHT = STORIES * STORY;

/** A place in the house. `shown` if it's one of the big ones, facing you. */
interface Spot extends Place {
  shown: boolean;
}

/**
 * Every card's place in the house, from the bottom up: pairs leaning together,
 * and a floor across each row of pairs for the next to stand on.
 */
export function planHouse(): Spot[] {
  const [sin, cos] = [Math.sin(LEAN), Math.cos(LEAN)];
  const left = facing(new Vector3(sin, cos, 0), new Vector3(-cos, sin, 0));
  const right = facing(new Vector3(-sin, cos, 0), new Vector3(cos, sin, 0));
  const flat = facing(new Vector3(1, 0, 0), new Vector3(0, 1, 0));
  const places: Spot[] = [];
  for (let story = 0; story < STORIES; story++) {
    const pairs = STORIES - story;
    const floor = story * STORY + 0.5;
    for (let i = 0; i < pairs; i++) {
      const x = (i - (pairs - 1) / 2) * SPACING;
      places.push({ position: new Vector3(x - REACH / 2 - 0.8, floor + RISE / 2, 0), turn: left, shown: true });
      places.push({ position: new Vector3(x + REACH / 2 + 0.8, floor + RISE / 2, 0), turn: right, shown: false });
    }
    for (let i = 0; i < pairs - 1; i++) {
      const x = (i - (pairs - 2) / 2) * SPACING;
      // Neighbors overlap, so every other one lies on top.
      places.push({ position: new Vector3(x, floor + RISE + 0.9 + (i % 2) * 1.1, 0), turn: flat, shown: false });
    }
  }
  return places;
}

const FIRST_CARD = 0.55;
const EACH_CARD = 0.06;
const FLIGHT = 0.8;
export const BUILT_AFTER = FIRST_CARD + EACH_CARD * DECK_SIZE + FLIGHT;

/** Sets `card` on its way from where it lay to its spot in the house, which turns as it's built. */
export function poseInHouse(card: Object3D, from: Place, to: Place, slot: number, time: number, turned: number) {
  const t = smooth(progress(time, FIRST_CARD + slot * EACH_CARD, FLIGHT));
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turned);
  card.position.lerpVectors(from.position, to.position.clone().applyQuaternion(turn), t);
  // Out and around, so nothing passes through what's already standing.
  const out = Math.sin(PI * t) * 70;
  card.position.x += Math.cos(slot * 2.4) * out;
  card.position.z += (0.6 + 0.4 * Math.sin(slot * 2.4)) * out;
  card.position.y += Math.sin(PI * t) * 30;
  card.quaternion.slerpQuaternions(from.turn, turn.multiply(to.turn), t);
}

export const SHUFFLE_TIME = 2.5;
/** How high above its seat in the box the deck is squared up. */
export const SQUARING_HEIGHT = CARD.height + 14;

/**
 * Puts the cards back: up into two halves over the box, riffled together, then
 * dropped in, to stick out by `rest`.
 */
export function poseInShuffle(card: Object3D, from: Place, i: number, time: number, box: Object3D, rest: number, seat: Seat) {
  const order = i / DECK_SIZE;
  const gather = smooth(progress(time, 0.12 + order * 0.34, 0.65));
  const riffle = smooth(progress(time, 1.15 + order * 0.6, 0.26));
  const drop = progress(time, 2.05, 0.34) ** 2;
  const side = i % 2 ? 1 : -1;
  const apart = side * (1 - riffle);

  const at = seat(MathUtils.lerp(SQUARING_HEIGHT, rest, drop));
  at.add(new Vector3(apart * 37, Math.sin(PI * riffle) * 9 - Math.abs(apart) * 3, 0).applyQuaternion(box.quaternion));
  const turn = box.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -apart * 0.2));
  card.position.lerpVectors(from.position, at, gather);
  card.position.z += Math.sin(PI * gather) * 45;
  card.quaternion.slerpQuaternions(from.turn, turn, gather);
}

/** Takes a card from the table, out in front of the box, up over the top, then down into it. `t` is from 0 to 1. */
export function poseFloatingBack(card: Object3D, from: Place, t: number, box: Object3D, rest: number, seat: Seat) {
  const lift = smooth(progress(t, 0, 0.7));
  const drop = smooth(progress(t, 0.7, 0.3));
  const at = seat(MathUtils.lerp(SQUARING_HEIGHT, rest, drop));
  card.position.lerpVectors(from.position, at, lift);
  card.position.y = MathUtils.lerp(from.position.y, at.y, lift ** 1.15);
  card.position.z += Math.sin(PI * lift ** 0.7) * 50;
  card.quaternion.slerpQuaternions(from.turn, box.quaternion, lift);
}
