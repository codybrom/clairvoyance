// How the table in deckBox3d gets onto the page.
import { MathUtils, Raycaster, Vector2, type Object3D } from "three";
import { BOX } from "./deckArt";
import type { Frame } from "./motion";
import { Stage3d } from "./stage3d";

/**
 * The canvas covers the window but hangs off the deck's element, the `stage`, so
 * it scrolls with the page and the box never drifts from its place.
 */
export class View {
  private picture: Stage3d;
  private ray = new Raycaster();

  /** How many pixels there are to a millimeter, before zooming. */
  scale = 1;
  /** How much height there is to fill, in millimeters. */
  headroom = 0;
  /** How many of the screen's own pixels a spark should be. */
  sparkSize = 1;

  constructor(
    private stage: HTMLElement,
    table: Object3D,
    step: (frame: Frame) => void,
  ) {
    this.picture = new Stage3d(stage, { object: table, distance: 2400, step, layout: () => this.layout() });
  }

  get prefersStill() {
    return this.picture.prefersStill;
  }

  open() {
    this.picture.open();
  }

  wake() {
    this.picture.wake();
  }

  /** A ray from the eye through the pointer. */
  aim(event: PointerEvent) {
    const view = this.picture.canvas.getBoundingClientRect();
    const at = new Vector2(((event.clientX - view.x) / view.width) * 2 - 1, 1 - ((event.clientY - view.y) / view.height) * 2);
    this.ray.setFromCamera(at, this.picture.camera);
    return this.ray;
  }

  private layout() {
    const { x, y: now } = this.stage.getBoundingClientRect();
    const size = this.stage.offsetWidth;
    // If it's been scrolled out of the window, cover the one it'll be in when it's back.
    const y = Math.max(now, Math.min(now + scrollY, size * 0.6));
    const [width, height] = [document.documentElement.clientWidth, window.innerHeight];
    this.picture.fit(-x, -y, width, height);
    // Look straight at the spot where the box stands, wherever that is on the
    // page, or perspective skews it. The rest of the space is for the cards.
    // DeckBox draws the box standing on this same spot.
    const foot = { x: x + size / 2, y: y + size * 1.47 };
    this.picture.camera.setViewOffset(width, height, width / 2 - foot.x, height / 2 - foot.y, width, height);
    this.scale = (size * 0.78) / BOX.width;
    this.headroom = (size * 1.5) / this.scale;
    // Finer on a small screen, where the whole deck is.
    this.sparkSize = MathUtils.clamp(size / 130, 1.2, 2.6) * this.picture.pixelRatio;
  }
}
