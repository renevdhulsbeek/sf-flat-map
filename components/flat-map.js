// <flat-map> — the floor plan of one level (Figma node 1777:53431).
//
// Attributes:
//   src     floor plan image. Without it, a placeholder says the map isn't available yet.
//   label   accessible name, e.g. "Level 4 - Exhibition Halls map"
//
// Zoom (from the Figma annotation):
//   - Double tap zooms in by 50% and centers the map on the tapped point, unless the edge of the
//     map prevents it.
//   - Double tap with two fingers zooms out by the same step.
//   - 100% is the minimum, 200% the maximum (so the steps are 100 → 150 → 200).
//   With a mouse: double-click zooms in, Shift or Alt + double-click zooms out.
//   When zoomed in, drag to pan (not in the annotation; added so the zoomed map is usable).
//
// Changing `src` fades the new map in and resets the zoom.

const MIN = 1, MAX = 2, STEP = 0.5;
const TAP_MS = 250, DOUBLE_MS = 320, SLOP = 10;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    display: block;
    aspect-ratio: 370 / 271;
  }
  .map {
    position: relative;
    width: 100%; height: 100%;
    overflow: hidden;
    border-radius: var(--radius-large);
    background: #0e28b8;                                  /* no token: map background in the Figma file */
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    cursor: zoom-in;
  }
  .map.zoomed { cursor: grab; }
  .map.panning { cursor: grabbing; }
  .content {
    position: absolute; inset: 0;
    transform-origin: 0 0;
    transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 200ms ease;
    will-change: transform;
  }
  .content.fading { opacity: 0; }
  .map.panning .content { transition: none; }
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
<div class="map" role="img">
  <div class="content"></div>
</div>`;

export class FlatMap extends HTMLElement {
  static observedAttributes = ['src', 'label'];

  #s = 1; #tx = 0; #ty = 0;
  #pointers = new Map();
  #gesture = null;      // { start, maxPointers, moved, x, y, panFrom }
  #lastTap = null;      // { time, fingers, x, y }
  #rendered = false;
  #fadeTimer;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$map = this.shadowRoot.querySelector('.map');
    this.$content = this.shadowRoot.querySelector('.content');
    this.$map.addEventListener('pointerdown', e => this.#down(e));
    this.$map.addEventListener('pointermove', e => this.#move(e));
    this.$map.addEventListener('pointerup', e => this.#up(e));
    this.$map.addEventListener('pointercancel', e => this.#up(e, true));
    this.$map.addEventListener('dblclick', e => e.preventDefault());
  }

  attributeChangedCallback(name, old, value) {
    if (name === 'label') { this.$map.setAttribute('aria-label', value ?? ''); return; }
    if (!this.#rendered) { this.#rendered = true; this.#render(value); return; }
    // Fade out, then show whatever `src` is by then (it may change again during the fade).
    this.$content.classList.add('fading');
    clearTimeout(this.#fadeTimer);
    this.#fadeTimer = setTimeout(() => {
      this.#render(this.getAttribute('src'));
      this.$content.classList.remove('fading');
    }, 200);
  }

  get zoom() { return this.#s; }

  #render(src) {
    this.#s = 1; this.#tx = 0; this.#ty = 0;
    this.#apply();
    this.$content.innerHTML = src
      ? `<div class="crop"><img alt="" draggable="false"></div>`
      : `<div class="empty">Map for this level isn't available yet</div>`;
    if (src) this.$content.querySelector('img').src = src;
  }

  #apply() {
    this.$content.style.transform = `translate(${this.#tx}px, ${this.#ty}px) scale(${this.#s})`;
    this.$map.classList.toggle('zoomed', this.#s > MIN);
  }

  #clamp() {
    const { width: w, height: h } = this.$map.getBoundingClientRect();
    this.#tx = Math.min(0, Math.max(w - w * this.#s, this.#tx));
    this.#ty = Math.min(0, Math.max(h - h * this.#s, this.#ty));
  }

  // Zoom in: put the tapped point in the center. Zoom out: keep the point under the fingers.
  #zoomTo(scale, x, y, center) {
    scale = Math.min(MAX, Math.max(MIN, scale));
    if (scale === this.#s) return;
    const { width: w, height: h } = this.$map.getBoundingClientRect();
    const cx = (x - this.#tx) / this.#s, cy = (y - this.#ty) / this.#s;   // point in map space
    this.#s = scale;
    this.#tx = (center ? w / 2 : x) - cx * scale;
    this.#ty = (center ? h / 2 : y) - cy * scale;
    this.#clamp();
    this.#apply();
    this.dispatchEvent(new CustomEvent('zoomchange', { bubbles: true, composed: true, detail: { zoom: scale } }));
  }

  #local(e) {
    const r = this.$map.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  #down(e) {
    this.$map.setPointerCapture(e.pointerId);
    this.#pointers.set(e.pointerId, this.#local(e));
    if (!this.#gesture) {
      const p = this.#local(e);
      this.#gesture = { start: e.timeStamp, maxPointers: 0, moved: false, x: p.x, y: p.y, panFrom: null };
    }
    const g = this.#gesture;
    g.maxPointers = Math.max(g.maxPointers, this.#pointers.size);
    // Mouse stand-in for the two-finger gesture.
    if (e.pointerType === 'mouse' && (e.shiftKey || e.altKey)) g.maxPointers = 2;
    // Midpoint of all fingers, used as the anchor for a two-finger tap.
    const pts = [...this.#pointers.values()];
    g.x = pts.reduce((a, p) => a + p.x, 0) / pts.length;
    g.y = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  }

  #move(e) {
    const g = this.#gesture;
    if (!g || !this.#pointers.has(e.pointerId)) return;
    const p = this.#local(e);
    const from = this.#pointers.get(e.pointerId);
    if (!g.moved && Math.hypot(p.x - g.x, p.y - g.y) > SLOP && this.#pointers.size === 1) {
      g.moved = true;
      if (this.#s > MIN) { g.panFrom = { tx: this.#tx, ty: this.#ty, x: from.x, y: from.y }; this.$map.classList.add('panning'); }
    }
    if (g.panFrom && this.#pointers.size === 1) {
      this.#tx = g.panFrom.tx + (p.x - g.panFrom.x);
      this.#ty = g.panFrom.ty + (p.y - g.panFrom.y);
      this.#clamp();
      this.#apply();
    }
    if (Math.hypot(p.x - from.x, p.y - from.y) > SLOP) g.moved = true;
  }

  #up(e, cancelled = false) {
    this.#pointers.delete(e.pointerId);
    if (this.#pointers.size) return;
    const g = this.#gesture;
    this.#gesture = null;
    this.$map.classList.remove('panning');
    if (!g || cancelled || g.moved || e.timeStamp - g.start > TAP_MS) { this.#lastTap = null; return; }

    const tap = { time: e.timeStamp, fingers: Math.min(g.maxPointers, 2), x: g.x, y: g.y };
    const prev = this.#lastTap;
    const isDouble = prev && prev.fingers === tap.fingers && tap.time - prev.time < DOUBLE_MS &&
      Math.hypot(tap.x - prev.x, tap.y - prev.y) < 40;
    if (!isDouble) { this.#lastTap = tap; return; }
    this.#lastTap = null;
    if (tap.fingers === 1) this.#zoomTo(this.#s + STEP, tap.x, tap.y, true);
    else this.#zoomTo(this.#s - STEP, tap.x, tap.y, false);
  }
}

customElements.define('flat-map', FlatMap);
