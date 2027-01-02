// What the visitor is doing to the deck in deckBox3d: whether they're pointing at
// it, and what they mean by it.

/** How far the pointer has gone, or where it is, in pixels. */
export interface Travel {
  x: number;
  y: number;
}

/** What the deck does about it. */
export interface Handlers {
  /** Whether the cards are out, to be hit instead of turned. */
  isPlaying(): boolean;
  /** Pressed on the cards, or swept across them. */
  poke(event: PointerEvent): void;
  swipe(event: PointerEvent, travel: Travel): void;
  /** Took hold of the box, turned it by some amount over some `seconds`, and let go of it, maybe after holding it still. */
  grab(): void;
  turn(travel: Travel, seconds: number): void;
  letGo(wasStill: boolean): void;
  /** Clicked, tapped, or pressed Enter or Space. */
  choose(byKey: boolean): void;
  /** Pressed an arrow key. Each is -1, 0 or 1. */
  arrow(way: Travel): void;
  /** Anything happened at all. */
  noticed(): void;
}

/** Any less, in pixels, and it was a shaky click. */
const A_DRAG = 6;
const ARROWS: Record<string, Travel | undefined> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export class Visitor {
  /** When the deck began waiting for them, in ms: when they last did something, or when it last did something for them. */
  waitingSince = -Infinity;
  private steeredAt = -Infinity;
  private isHovering = false;
  private isFocused = false;
  private drag: { id: number; x: number; y: number; time: number; moved: number } | null = null;
  /** Whether the last press turned into something other than a click. */
  private wasDrag = false;
  /** Where the pointer last was, while the cards are out. */
  private pointer: Travel | null = null;
  private canHover = matchMedia("(hover: hover)");

  constructor(
    private stage: HTMLElement,
    private handlers: Handlers,
  ) {
    stage.tabIndex = 0;
    stage.role = "button";
    this.watchPresence();
    this.watchPointer();
    this.watchKeys();
    this.keepTextUnselected();
  }

  get isDragging() {
    return this.drag !== null;
  }

  get isHere() {
    return this.isHovering || this.isFocused || this.isDragging;
  }

  get hasTouched() {
    return this.waitingSince > 0;
  }

  /** How long to wait, in ms, before taking it that they've left. */
  get patienceMs() {
    // A touch screen can't tell that you're still looking.
    return this.canHover.matches ? 1400 : 5000;
  }

  /** Whether they've just turned the box, and it should stay how they put it. */
  hasJustSteered(now: number) {
    return now - this.steeredAt < 700;
  }

  /** Starts the wait over. */
  keepWaiting() {
    this.waitingSince = performance.now();
  }

  /** Takes the box out of their hand, and letting go does nothing. */
  takeBox() {
    if (this.drag) this.wasDrag = true;
    this.drag = null;
    this.stage.classList.remove("is-held");
  }

  private watchPresence() {
    const { stage, handlers } = this;
    stage.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      this.isHovering = true;
      handlers.noticed();
    });
    stage.addEventListener("pointerleave", () => {
      this.isHovering = false;
      this.pointer = null;
      this.keepWaiting();
      handlers.noticed();
    });
    stage.addEventListener("focus", () => {
      this.isFocused = stage.matches(":focus-visible");
      handlers.noticed();
    });
    stage.addEventListener("blur", () => {
      this.isFocused = false;
      this.keepWaiting();
      handlers.noticed();
    });
  }

  private watchPointer() {
    const { stage, handlers } = this;
    stage.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || this.drag) return;
      const { clientX: x, clientY: y } = event;
      this.wasDrag = handlers.isPlaying();
      if (this.wasDrag) {
        this.pointer = { x, y };
        handlers.poke(event);
      } else {
        this.drag = { id: event.pointerId, x, y, time: event.timeStamp, moved: 0 };
        // From the start, or letting go outside the deck would go unnoticed.
        stage.setPointerCapture(event.pointerId);
        handlers.grab();
      }
      handlers.noticed();
    });
    stage.addEventListener("pointermove", (event) => {
      if (handlers.isPlaying()) this.sweep(event);
      if (event.pointerId === this.drag?.id) this.pull(event, this.drag);
    });
    const release = (event: PointerEvent) => {
      if (event.pointerId !== this.drag?.id) return;
      this.wasDrag = this.drag.moved > A_DRAG;
      const wasStill = event.timeStamp - this.drag.time > 80;
      this.drag = null;
      this.keepWaiting();
      stage.classList.remove("is-held");
      handlers.letGo(wasStill);
      handlers.noticed();
    };
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("click", () => {
      if (!this.wasDrag) handlers.choose(false);
      this.wasDrag = false;
      handlers.noticed();
    });
  }

  private sweep(event: PointerEvent) {
    const { clientX: x, clientY: y } = event;
    const from = this.pointer ?? { x, y };
    this.pointer = { x, y };
    this.handlers.swipe(event, { x: x - from.x, y: y - from.y });
  }

  private pull(event: PointerEvent, drag: NonNullable<Visitor["drag"]>) {
    const { clientX: x, clientY: y, timeStamp: time } = event;
    const travel = { x: x - drag.x, y: y - drag.y };
    const seconds = Math.max(0.004, (time - drag.time) / 1000);
    drag.moved += Math.hypot(travel.x, travel.y);
    Object.assign(drag, { x, y, time });
    if (drag.moved > A_DRAG) {
      this.steeredAt = performance.now();
      this.stage.classList.add("is-held");
    }
    this.handlers.turn(travel, seconds);
    this.handlers.noticed();
  }

  private watchKeys() {
    this.stage.addEventListener("keydown", (event) => {
      // Those are the browser's, like Alt and an arrow to go back.
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const way = ARROWS[event.key];
      if (!way && event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (way) {
        this.isFocused = true;
        this.keepWaiting();
        this.steeredAt = performance.now();
        this.handlers.arrow(way);
      } else this.handlers.choose(true);
      this.handlers.noticed();
    });
  }

  /** Clicking on the deck, or the empty space its cards fly around in, would otherwise select the text beside it. */
  private keepTextUnselected() {
    const { stage } = this;
    document.addEventListener("mousedown", (event) => {
      const { left, right, top, bottom, width } = stage.getBoundingClientRect();
      const room = width * 0.4;
      const { clientX: x, clientY: y } = event;
      const isNear = x > left - room && x < right + room && y > top - room && y < bottom + room;
      const isOnText = (event.target as Element).closest("p, li, h1, h2, h3, a, button, header, footer");
      if (stage.contains(event.target as Node) || (isNear && !isOnText)) event.preventDefault();
    });
    stage.addEventListener("dragstart", (event) => event.preventDefault());
  }
}
