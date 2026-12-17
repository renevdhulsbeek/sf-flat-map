// <flat-map> — the floor plan of one level (Figma node 1777:53431).
//
// The element fills the screen; the map sits in it 16px from the left and right edges and
// vertically centered. Zooming scales the map itself on screen (it can grow past the screen),
// rather than zooming inside a fixed frame.
//
// Attributes:
//   src     floor plan image. Without it, a placeholder says the map isn't available yet.
//   label   accessible name, e.g. "Level 4 - Exhibition Hall map"
//   pin     "x y": a point in the floor plan image's own pixels, e.g. "470 770". Shows the
//           location pin (Figma node 2218:1504) with its tip 8px above that point. It stays
//           the same size and distance on screen at every zoom. The pin enters with a jump when
//           it appears or moves to another point (it just appears with reduced motion).
//
// Gestures:
//   - Double tap: zoom in by 75% and move the tapped point to the center of the screen.
//   - Two-finger double tap: zoom out by 75%.
//   - The steps are 100, 175, 250 and 300% (the last step is shortened to the 300% maximum).
//   - Pinch: zoom in and out gradually around the fingers. The map never rotates.
//   - Press-drag: pan, along an axis where the map is larger than the screen.
//   - Zoom runs from 100% (the initial view, never smaller) to 300%.
//   - The map never moves further than 16px from a screen edge: when it's wider than the screen
//     minus the margins, its edges can't come inside the 16px margin; when it's narrower, it stays
//     centered.
//   Mouse and trackpad: double-click zooms in, Shift or Alt + double-click zooms out, a trackpad
//   pinch (Ctrl + wheel) zooms gradually, drag pans.
//
// Changing `src` fades the new map in and resets the zoom.
//
// While zoomed in past 100% the element has the `zoomed` attribute, and `zoomedchange`
// (detail { zoomed }) fires whenever that flips, however the zoom changed. resetView() goes back
// to 100%, centered.

const MIN = 1, MAX = 3, STEP = 0.75, MARGIN = 16;
// While the map fits the screen it sits this many px off the vertical center (negative = up).
const RAISE = 0;
// The plan is a crop of a larger export: the crop box in the map, and the image in the crop box,
// both in % (left, top, width, height). The CSS below uses the same numbers.
const CROP = [4.37, 4.4, 91.44, 95.67], IMAGE = [-4.45, -68.89, 109.37, 309.44];
// assets/pin.svg is 56 × 62.63 including its shadow; the tip of the pin is at (28, 52.63).
const PIN_TIP = { x: 28, y: 52.63 };
// The pin's tip floats this many screen px above the booth point, at every zoom.
const PIN_LIFT = 8;
// The pin enters with a jump: height in screen px, duration, and a delay so the Explore The Map
// sheet has mostly slid away first. The pin stays invisible until the jump starts.
const JUMP = { height: 20, ms: 600, delay: 200 };
const TAP_MS = 250, DOUBLE_MS = 320, SLOP = 10;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    display: block;
    position: absolute; inset: 0;
    overflow: hidden;
    pointer-events: none;
  }
  .map {
    position: absolute;
    left: 0; top: 0;
    width: calc(100% - ${2 * MARGIN}px);
    aspect-ratio: 370 / 271;
    overflow: hidden;
    border-radius: var(--radius-large);
    background: #0e28b8;                                  /* no token: map background in the Figma file */
    transform-origin: 0 0;
    touch-action: none;                                   /* we handle pinch and pan; the page never zooms */
    user-select: none;
    -webkit-user-select: none;
    pointer-events: auto;
    cursor: zoom-in;
    will-change: transform;
  }
  .map.animate { transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1); }
  .map.zoomed { cursor: grab; }
  .map.panning { cursor: grabbing; }
  .content {
    position: absolute; inset: 0;
    transition: opacity 200ms ease;
  }
  .content.fading { opacity: 0; }
  /* The plan is a crop of a larger export; these numbers place it exactly as in Figma (image 5). */
  .crop {
    position: absolute;
    left: 4.37%;   top: 4.4%;                             /* 16.17 / 370, 11.93 / 271 */
    width: 91.44%; height: 95.67%;                        /* 338.344 / 370, 259.25 / 271 */
    overflow: hidden;
  }
  .crop img {
    position: absolute;
    left: -4.45%; top: -68.89%;
    width: 109.37%; height: 309.44%;
    max-width: none;
    pointer-events: none;
    -webkit-user-drag: none;
  }
  /* Left and top are the booth point; the margin puts the tip PIN_LIFT px above it. scale(1 / zoom)
     around the booth point keeps the pin its Figma size and the lift at PIN_LIFT screen px. */
  .pin {
    position: absolute;
    width: 56px; height: 62.63px;
    margin: -${PIN_TIP.y + PIN_LIFT}px 0 0 -${PIN_TIP.x}px;
    transform-origin: ${PIN_TIP.x}px ${PIN_TIP.y + PIN_LIFT}px;
    pointer-events: none;
    -webkit-user-drag: none;
  }
  .pin[hidden] { display: none; }
  .map.animate .pin { transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1); }
  /* The entrance is the jump: the pin pops out of the booth point (fading and growing in) on its
     way up, comes back down, and rebounds a little on landing. Until the jump starts it's
     invisible (fill: both keeps the 0% frame during the delay). translate and scale work in map
     space around the booth point, so the height is divided by the zoom (--zoom). */
  .pin.jump { animation: pin-jump ${JUMP.ms}ms ${JUMP.delay}ms both; }
  @keyframes pin-jump {
    0%   { translate: 0 0; scale: 0.6; opacity: 0; animation-timing-function: cubic-bezier(0.2, 0.7, 0.4, 1); }
    15%  { opacity: 1; }
    40%  { translate: 0 calc(-${JUMP.height}px / var(--zoom, 1)); scale: 1; animation-timing-function: cubic-bezier(0.6, 0, 0.8, 0.3); }
    75%  { translate: 0 0; animation-timing-function: ease-out; }
    87%  { translate: 0 calc(-3px / var(--zoom, 1)); animation-timing-function: ease-in; }
    100% { translate: 0 0; scale: 1; opacity: 1; }
  }
  @media (prefers-reduced-motion: reduce) { .pin.jump { animation: none; } }
  .empty {
    position: absolute; inset: 0;
    display: grid;
    place-items: center;
    padding: var(--space-24);
    text-align: center;
    color: var(--content-inverse-secondary);
    font-family: var(--body-medium-family), system-ui, sans-serif;
    font-size: var(--body-medium-size);
    line-height: var(--body-medium-line-height);
  }
</style>
<div class="map" role="img"><div class="content"></div></div>`;

export class FlatMap extends HTMLElement {
  static observedAttributes = ['src', 'label', 'pin'];

  // View: scale and the map's top-left corner in the element's coordinates.
  #s = 1; #x = 0; #y = 0;
  #pointers = new Map();   // pointerId → { x, y }
  #gesture = null;         // { start, maxPointers, moved, x, y, pan?, pinch? }
  #lastTap = null;         // { time, fingers, x, y }
  #rendered = false;
  #fadeTimer;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$map = this.shadowRoot.querySelector('.map');
    this.$content = this.shadowRoot.querySelector('.content');
    const m = this.$map;
    m.addEventListener('pointerdown', e => this.#down(e));
    m.addEventListener('pointermove', e => this.#move(e));
    m.addEventListener('pointerup', e => this.#up(e));
    m.addEventListener('pointercancel', e => this.#up(e, true));
    m.addEventListener('dblclick', e => e.preventDefault());
    m.addEventListener('wheel', e => this.#wheel(e), { passive: false });
    // Safari's own pinch-zoom of the page.
    for (const type of ['gesturestart', 'gesturechange']) m.addEventListener(type, e => e.preventDefault());
    new ResizeObserver(() => this.#place(this.#s, this.#x, this.#y)).observe(this);
  }

  connectedCallback() { this.#reset(); }

  attributeChangedCallback(name, old, value) {
    if (name === 'label') { this.$map.setAttribute('aria-label', value ?? ''); return; }
    if (name === 'pin') { this.#placePin(); return; }
    if (!this.#rendered) { this.#rendered = true; this.#render(value); return; }
    // Fade out, then show whatever `src` is by then (it may change again during the fade).
    this.$content.classList.add('fading');
    clearTimeout(this.#fadeTimer);
    this.#fadeTimer = setTimeout(() => {
      this.#render(this.getAttribute('src'));
      this.#reset(true);
      this.$content.classList.remove('fading');
    }, 200);
  }

  get zoom() { return this.#s; }

  // ---- for the guided tour: the gestures, driven from code (points are client px) -----------

  // Client point of a point in the floor plan image (its own px), or null without a map.
  clientPoint(ix, iy) {
    const img = this.$content.querySelector('.crop img');
    if (!img?.naturalWidth) return null;
    const r = img.getBoundingClientRect();
    return { x: r.left + ix / img.naturalWidth * r.width, y: r.top + iy / img.naturalHeight * r.height };
  }
  // What a double tap (dir 1) or two-finger double tap (dir -1) at this point does.
  zoomStep(dir, x, y) { this.#zoomStep(dir, this.#local({ clientX: x, clientY: y })); }
  // One frame of a pinch: zoom to `scale` keeping the map point under (x, y) where it is.
  zoomAround(scale, x, y) {
    const p = this.#local({ clientX: x, clientY: y }), m = this.#toMap(p);
    const s = Math.min(MAX, Math.max(MIN, scale));
    this.#place(s, p.x - m.x * s, p.y - m.y * s);
  }
  // One frame of a drag: move the map by (dx, dy) px, within the same limits as a finger.
  panBy(dx, dy) { this.#place(this.#s, this.#x + dx, this.#y + dy); }
  resetView() { this.#reset(true); this.#emitZoom(); }
  get pinElement() { return this.$content.querySelector('.pin:not([hidden])'); }
  // Play the pin's entrance again, e.g. when the narration talks about it.
  jumpPin() {
    const pin = this.pinElement;
    if (!pin) return;
    pin.classList.remove('jump');
    void pin.offsetWidth;
    pin.classList.add('jump');
  }

  #render(src) {
    this.$content.innerHTML = src
      ? `<div class="crop"><img alt="" draggable="false"></div>
         <img class="pin" src="assets/pin.svg" alt="" draggable="false" hidden>`
      : `<div class="empty">Map for this level isn't available yet</div>`;
    if (!src) return;
    const img = this.$content.querySelector('.crop img');
    // The pin needs the image's own size to find the point, so place it once the image is in.
    img.addEventListener('load', () => this.#placePin());
    img.src = src;
  }

  // Put the pin over the `pin` point, converted from image pixels to % of the map.
  #placePin() {
    const pin = this.$content.querySelector('.pin');
    if (!pin) return;
    const img = this.$content.querySelector('.crop img');
    const point = (this.getAttribute('pin') ?? '').trim().split(/[\s,]+/).map(Number);
    const ok = point.length === 2 && point.every(Number.isFinite) && img.naturalWidth;
    const appears = ok && (pin.hidden || pin.dataset.point !== point.join(' '));
    pin.hidden = !ok;
    pin.dataset.point = ok ? point.join(' ') : '';
    if (!ok) return;
    const along = (v, size, i) => CROP[i] + CROP[i + 2] * (IMAGE[i] + IMAGE[i + 2] * v / size) / 100;
    pin.style.left = `${along(point[0], img.naturalWidth, 0)}%`;
    pin.style.top = `${along(point[1], img.naturalHeight, 1)}%`;
    this.#scalePin(pin);
    if (appears) {
      // Restart the jump, also when it's still running from the previous booth.
      pin.classList.remove('jump');
      void pin.offsetWidth;
      pin.classList.add('jump');
    }
  }

  #scalePin(pin = this.$content.querySelector('.pin')) {
    if (!pin) return;
    pin.style.transform = `scale(${1 / this.#s})`;
    pin.style.setProperty('--zoom', this.#s);
  }

  // ---- geometry ------------------------------------------------------------------------------

  // Map size at 100% and the element (screen) size.
  #metrics() {
    const W = this.clientWidth, H = this.clientHeight;
    const w = W - 2 * MARGIN;
    return { W, H, w, h: w * 271 / 370 };
  }

  // Keep the map within the margins on one axis. When it's larger than the screen, its edges
  // can't come inside the 16px margin. When it fits: centered (moved by `shift` px, but not past
  // a margin), or with `free`, it can move anywhere between the 16px margins.
  #clampAxis(pos, size, screen, free = false, shift = 0) {
    const room = screen - 2 * MARGIN;
    if (size <= room + 0.5) {
      if (!free) return Math.min(screen - MARGIN - size, Math.max(MARGIN, (screen - size) / 2 + shift));
      return Math.min(screen - MARGIN - size, Math.max(MARGIN, pos));
    }
    return Math.min(MARGIN, Math.max(screen - MARGIN - size, pos));
  }

  #place(s, x, y, animate = false) {
    const { W, H, w, h } = this.#metrics();
    if (!W) return;
    this.#s = Math.min(MAX, Math.max(MIN, s));
    // Once the map is wider than the screen, it can also move up and down, even while it's
    // still shorter than the screen.
    const wide = w * this.#s > W - 2 * MARGIN + 0.5;
    this.#x = this.#clampAxis(x, w * this.#s, W);
    this.#y = this.#clampAxis(y, h * this.#s, H, wide, RAISE);
    this.$map.classList.toggle('animate', animate);
    this.$map.style.transform = `translate(${this.#x}px, ${this.#y}px) scale(${this.#s})`;
    const zoomed = this.#s > MIN + 0.001;
    this.$map.classList.toggle('zoomed', zoomed);
    if (zoomed !== this.hasAttribute('zoomed')) {
      this.toggleAttribute('zoomed', zoomed);
      this.dispatchEvent(new CustomEvent('zoomedchange', { bubbles: true, composed: true, detail: { zoomed } }));
    }
    this.#scalePin();
  }

  #reset(animate = false) { this.#place(1, 0, 0, animate); }

  // Map-space point (unscaled px from the map's top-left) under a screen point.
  #toMap(p) { return { x: (p.x - this.#x) / this.#s, y: (p.y - this.#y) / this.#s }; }

  #zoomStep(dir, p) {
    // Steps count from 100%: 100, 175, 250, … and the last one is capped at MAX (300).
    // From an in-between zoom (after a pinch), go to the next step in that direction.
    const k = (this.#s - MIN) / STEP;
    const next = dir > 0 ? Math.floor(k + 1e-6) + 1 : Math.ceil(k - 1e-6) - 1;
    const s = Math.min(MAX, Math.max(MIN, MIN + next * STEP));
    if (s === this.#s) return;
    const m = this.#toMap(p);
    const { W, H } = this.#metrics();
    // Zoom in: the tapped point moves to the screen center. Zoom out: it stays under the fingers.
    const at = dir > 0 ? { x: W / 2, y: H / 2 } : p;
    this.#place(s, at.x - m.x * s, at.y - m.y * s, true);
    this.#emitZoom();
  }

  #emitZoom() {
    this.dispatchEvent(new CustomEvent('zoomchange', { bubbles: true, composed: true, detail: { zoom: this.#s } }));
  }

  // ---- input ---------------------------------------------------------------------------------

  #local(e) {
    const r = this.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  #midpoint() {
    const pts = [...this.#pointers.values()];
    return {
      x: pts.reduce((a, p) => a + p.x, 0) / pts.length,
      y: pts.reduce((a, p) => a + p.y, 0) / pts.length,
    };
  }

  #spread() {
    const [a, b] = [...this.#pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  #down(e) {
    try { this.$map.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    this.#pointers.set(e.pointerId, this.#local(e));
    const mid = this.#midpoint();
    if (!this.#gesture) this.#gesture = { start: e.timeStamp, maxPointers: 0, moved: false, x: mid.x, y: mid.y };
    const g = this.#gesture;
    g.maxPointers = Math.max(g.maxPointers, this.#pointers.size);
    if (e.pointerType === 'mouse' && (e.shiftKey || e.altKey)) g.maxPointers = 2;   // mouse stand-in for two fingers
    g.x = mid.x; g.y = mid.y;
    // Every change in the number of fingers restarts pan or pinch from the current view.
    this.#startTracking();
  }

  #startTracking() {
    const g = this.#gesture;
    if (!g) return;
    const mid = this.#midpoint();
    g.pan = null; g.pinch = null;
    if (this.#pointers.size >= 2) {
      g.pinch = { spread: Math.max(1, this.#spread()), s: this.#s, anchor: this.#toMap(mid) };
    } else if (this.#pointers.size === 1) {
      g.pan = { x: mid.x, y: mid.y, mx: this.#x, my: this.#y };
    }
  }

  #move(e) {
    const g = this.#gesture;
    if (!g || !this.#pointers.has(e.pointerId)) return;
    const p = this.#local(e);
    this.#pointers.set(e.pointerId, p);
    if (!g.moved) {
      // A tap stays a tap until the fingers travel or spread more than SLOP.
      const mid = this.#midpoint();
      const travel = Math.hypot(mid.x - g.x, mid.y - g.y);
      const stretch = g.pinch ? Math.abs(this.#spread() - g.pinch.spread) : 0;
      if (travel > SLOP || stretch > SLOP) g.moved = true; else return;
    }

    if (g.pinch && this.#pointers.size >= 2) {
      // Scale with the distance between the fingers, keep the map point between them under them.
      // Only distance counts, so twisting the fingers never rotates the map.
      const mid = this.#midpoint();
      const s = Math.min(MAX, Math.max(MIN, g.pinch.s * this.#spread() / g.pinch.spread));
      this.#place(s, mid.x - g.pinch.anchor.x * s, mid.y - g.pinch.anchor.y * s);
    } else if (g.pan) {
      this.$map.classList.add('panning');
      this.#place(this.#s, g.pan.mx + (p.x - g.pan.x), g.pan.my + (p.y - g.pan.y));
    }
  }

  #up(e, cancelled = false) {
    this.#pointers.delete(e.pointerId);
    const g = this.#gesture;
    if (this.#pointers.size) { this.#startTracking(); return; }
    this.#gesture = null;
    this.$map.classList.remove('panning');
    if (g?.pinch || g?.moved) this.#emitZoom();
    if (!g || cancelled || g.moved || e.timeStamp - g.start > TAP_MS) { this.#lastTap = null; return; }

    const tap = { time: e.timeStamp, fingers: Math.min(g.maxPointers, 2), x: g.x, y: g.y };
    const prev = this.#lastTap;
    const isDouble = prev && prev.fingers === tap.fingers && tap.time - prev.time < DOUBLE_MS &&
      Math.hypot(tap.x - prev.x, tap.y - prev.y) < 40;
    if (!isDouble) { this.#lastTap = tap; return; }
    this.#lastTap = null;
    this.#zoomStep(tap.fingers === 1 ? 1 : -1, tap);
  }

  // Trackpad pinch arrives as Ctrl + wheel. Plain scrolling is left alone.
  #wheel(e) {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const p = this.#local(e);
    const m = this.#toMap(p);
    const s = Math.min(MAX, Math.max(MIN, this.#s * Math.exp(-e.deltaY * 0.01)));
    this.#place(s, p.x - m.x * s, p.y - m.y * s);
  }
}

customElements.define('flat-map', FlatMap);
