// What the site's 3D pieces (deckView, grimoire3d) have in common: a canvas on
// the page, the light, and drawing only while something moves and can be seen.
// One unit is one CSS pixel.
import { AmbientLight, DirectionalLight, MathUtils, PerspectiveCamera, Scene, WebGLRenderer, type Object3D } from "three";
import { Frame } from "./motion";

const { PI } = Math;

export interface Piece {
  /** What to draw. */
  object: Object3D;
  /** How far away to look at it from. The closer, the stronger the perspective. */
  distance: number;
  /** Places the canvas, with `fit`. Called whenever the page changes size. */
  layout(): void;
  /** Moves everything along. */
  step(frame: Frame): void;
}

export class Stage3d {
  readonly camera: PerspectiveCamera;
  private renderer = new WebGLRenderer({ alpha: true, antialias: true });
  private scene = new Scene();
  private noMotion = matchMedia("(prefers-reduced-motion: reduce)");
  /** The frame that's been asked for, and when the last one was, or 0 if it was at rest. */
  private request = 0;
  private last = 0;
  private inView = true;

  constructor(
    private element: HTMLElement,
    private piece: Piece,
  ) {
    this.canvas.setAttribute("aria-hidden", "true");
    this.camera = new PerspectiveCamera(30, 1, 100, piece.distance * 2);
    this.camera.position.z = piece.distance;
    // Mostly even light, so the colors match the page, with enough from above to
    // tell the sides apart.
    const sun = new DirectionalLight(0xffffff, 0.34 * PI);
    sun.position.set(-0.45, 0.75, 1);
    this.scene.add(new AmbientLight(0xffffff, 0.74 * PI), sun, piece.object);
  }

  get canvas() {
    return this.renderer.domElement;
  }

  get prefersStill() {
    return this.noMotion.matches;
  }

  get isVisible() {
    return this.inView;
  }

  get pixelRatio() {
    return this.renderer.getPixelRatio();
  }

  /** Puts it on the page and starts drawing. */
  open() {
    this.layout();
    // Right away, so it can take the place of whatever's there without a flash.
    cancelAnimationFrame(this.request);
    this.draw(performance.now());
    this.element.append(this.canvas);
    const sizes = new ResizeObserver(() => this.layout());
    sizes.observe(document.documentElement);
    sizes.observe(this.element);
    addEventListener("resize", () => this.layout());
    new IntersectionObserver((entries) => {
      // There can be several if the page was busy, oldest first.
      this.inView = entries.at(-1)!.isIntersecting;
      this.last = 0;
      this.wake();
    }).observe(this.element);
    this.noMotion.addEventListener("change", () => this.wake());
    this.canvas.addEventListener("webglcontextrestored", () => this.wake());
  }

  /** Asks for another frame. They keep coming until one is at rest. */
  wake() {
    if (!this.request && this.inView) this.request = requestAnimationFrame((now) => this.draw(now));
  }

  /** Puts the canvas at a spot on the element, in pixels, and the eye straight in front of its middle. */
  fit(left: number, top: number, width: number, height: number) {
    const { canvas, renderer, camera } = this;
    canvas.style.left = `${left}px`;
    canvas.style.top = `${top}px`;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.fov = 2 * MathUtils.radToDeg(Math.atan(height / 2 / this.piece.distance));
    camera.updateProjectionMatrix();
  }

  private layout() {
    this.piece.layout();
    this.wake();
  }

  private draw(now: number) {
    this.request = 0;
    const frame = new Frame(MathUtils.clamp((now - (this.last || now - 16)) / 1000, 0, 0.033), now, this.prefersStill);
    this.last = now;
    this.piece.step(frame);
    this.renderer.render(this.scene, this.camera);
    if (frame.isLast) this.last = 0;
    else this.wake();
  }
}
