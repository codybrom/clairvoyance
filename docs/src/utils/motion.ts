// How things in the site's 3D pieces get from one place to another.
import { MathUtils } from "three";

const { PI } = Math;

export const smooth = (t: number) => t * t * (3 - 2 * t);
/** How far through a stretch of time it is, from 0 to 1. */
export const progress = (time: number, start: number, length: number) => MathUtils.clamp((time - start) / length, 0, 1);
/** The same direction as `target`, but the fewest turns away from `angle`. */
export const nearestTurn = (angle: number, target: number) => target + Math.round((angle - target) / (2 * PI)) * 2 * PI;

/** One step of the animation. Drawing stops after a frame in which nothing asked for another. */
export class Frame {
  isLast = true;

  constructor(
    /** Seconds since the one before, but never more than 0.033, so a slow page slows it down instead of making it jump. */
    readonly dt: number,
    /** In milliseconds, on the same clock as `performance.now()`. */
    readonly now: number,
    /** The visitor prefers less motion, so things change at once instead of moving. */
    readonly still: boolean,
  ) {}

  keepGoing() {
    this.isLast = false;
  }

  /** Moves a value toward a target, covering the same share of the gap each second, and stops when it's `close`. */
  settle(value: number, target: number, rate: number, close = 0.02) {
    if (this.still || Math.abs(value - target) < close) return target;
    this.keepGoing();
    return MathUtils.damp(value, target, rate, this.dt);
  }
}
