// How the lid of the box in deckBox3d opens and shuts.
import { MathUtils, type Object3D } from "three";
import type { Frame } from "./motion";
import { LID, TONGUE } from "./deckModel";

/** How far the lid and its tongue lean from upright, in degrees. */
const POSES = {
  shut: { lid: 90, tongue: 180 },
  /** Something inside is pushing, and the seal holds. */
  strained: { lid: 87.5, tongue: 180 },
  open: { lid: MathUtils.radToDeg(LID.open), tongue: MathUtils.radToDeg(TONGUE.open) },
};

export class Lid {
  /** What it's moving toward. */
  pose: keyof typeof POSES = "shut";
  private angle = POSES.shut.lid;
  private tongueAngle = POSES.shut.tongue;

  constructor(
    private lid: Object3D,
    private tongue: Object3D,
  ) {}

  /** Open far enough for the cards to get out. */
  get isOpen() {
    return this.angle < 20;
  }

  get isShut() {
    return this.angle === POSES.shut.lid && this.tongueAngle === POSES.shut.tongue;
  }

  /** `blocked` if cards are sticking out. `suddenly` if it's being thrown open. */
  step(frame: Frame, blocked: boolean, suddenly: boolean) {
    const target = POSES[this.pose];
    const shutting = target.lid > this.angle + 1;
    // Shutting, the cards drop first, then the tongue folds in, then the lid.
    if (shutting && blocked) frame.keepGoing();
    else {
      // Opening, the tongue waits until the lid has pulled it out.
      const waits = this.angle > 40 && target.tongue < this.tongueAngle;
      this.tongueAngle = frame.settle(this.tongueAngle, target.tongue, waits ? 0.001 : 11);
    }
    if (shutting && this.tongueAngle <= 165) frame.keepGoing();
    else this.angle = frame.settle(this.angle, target.lid, this.pose === "strained" || suddenly ? 24 : 11);

    this.lid.rotation.x = MathUtils.degToRad(this.angle);
    this.tongue.rotation.x = MathUtils.degToRad(this.tongueAngle - this.angle);
  }
}
