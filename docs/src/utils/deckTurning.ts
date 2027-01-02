// How the box in deckBox3d turns. It only tips and turns, like a globe on its
// stand, so it never leans sideways. All angles are in radians.
import { MathUtils } from "three";
import { nearestTurn, type Frame } from "./motion";

export interface Facing {
  /** Toward you, from upright. */
  tip: number;
  /** Around, like a door. */
  heading: number;
}

const FASTEST_SPIN = 9;
/** Any faster, and the cards inside can't keep up. */
const FASTEST_TURN = 11;

export class Turning {
  /** Where the box is, which is a little behind where it's been `asked` to be. */
  readonly held: Facing;
  private asked: Facing;
  /** Per second. */
  private spin: Facing = { tip: 0, heading: 0 };

  constructor(start: Facing) {
    this.held = { ...start };
    this.asked = { ...start };
  }

  get isUpright() {
    return Math.abs(Math.sin(this.held.tip)) < 0.06 && Math.cos(this.held.tip) > 0;
  }

  /** Far enough for cards to slide out. */
  get isTippedOver() {
    return Math.cos(this.held.tip) < 0.7;
  }

  /** Turns it by hand. */
  by({ tip, heading }: Facing) {
    this.asked.tip += tip;
    // Upside down, it turns the other way to keep following the pointer.
    this.asked.heading += Math.cos(this.asked.tip) < 0 ? -heading : heading;
  }

  /** Moves its speed some `share` of the way to a new one, to keep once you let go. */
  spinAt({ tip, heading }: Facing, share = 1) {
    const mix = (from: number, to: number) => MathUtils.clamp(MathUtils.lerp(from, to, share), -FASTEST_SPIN, FASTEST_SPIN);
    this.spin = { tip: mix(this.spin.tip, tip), heading: mix(this.spin.heading, heading) };
  }

  push({ tip, heading }: Facing) {
    this.spinAt({ tip: this.spin.tip + tip, heading: this.spin.heading + heading });
  }

  stop() {
    this.spin = { tip: 0, heading: 0 };
  }

  /** Keeps spinning, slower and slower. Returns whether it still is. */
  coast(frame: Frame) {
    if (Math.hypot(this.spin.tip, this.spin.heading) <= 0.02) return false;
    this.by({ tip: this.spin.tip * frame.dt, heading: this.spin.heading * frame.dt });
    this.spinAt({ tip: 0, heading: 0 }, 1 - Math.exp(-2.6 * frame.dt));
    frame.keepGoing();
    return true;
  }

  /** Eases toward facing some way, by the shortest turn. */
  toward(frame: Frame, goal: Facing, rate: number) {
    const { asked } = this;
    asked.tip = frame.settle(asked.tip, nearestTurn(asked.tip, goal.tip), rate, 0.002);
    asked.heading = frame.settle(asked.heading, nearestTurn(asked.heading, goal.heading), rate, 0.002);
  }

  /** Tips it right over, toward you. */
  pourOut(frame: Frame) {
    this.asked.tip = MathUtils.damp(this.asked.tip, nearestTurn(this.asked.tip, Math.PI * 0.97), 5, frame.dt);
    frame.keepGoing();
  }

  step(frame: Frame) {
    const follow = (from: number, to: number) => {
      if (frame.still) return to;
      const most = FASTEST_TURN * frame.dt;
      return from + MathUtils.clamp(frame.settle(from, to, 26, 0.0005) - from, -most, most);
    };
    this.held.tip = follow(this.held.tip, this.asked.tip);
    this.held.heading = follow(this.held.heading, this.asked.heading);
  }
}
