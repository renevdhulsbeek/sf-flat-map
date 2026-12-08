// <tour-cursor> — the touch indicator the guided tour moves across the screen.
//
// A 30px translucent dark circle with a white ring, like the touches iOS shows in screen
// recordings: it reads on the blue map and on the white sheets. A tap presses it in and sends out
// a ripple; two-finger gestures show a second circle.
//
// Place it over the screen (it fills its positioned parent and never takes input). Coordinates
// are in px from the parent's top-left. Every method returns a promise that settles when the
// motion ends. pause() and resume() freeze and continue whatever is running, including waits.

const SIZE = 30;
const EASE = 'cubic-bezier(0.45, 0, 0.2, 1)';

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute; inset: 0;
    pointer-events: none;
    overflow: hidden;
    border-radius: inherit;
  }
  .hand {
    position: absolute; left: 0; top: 0;
    opacity: 0;
    will-change: transform, opacity;
  }
  .dot, .ripple {
    position: absolute;
    left: ${-SIZE / 2}px; top: ${-SIZE / 2}px;
    width: ${SIZE}px; height: ${SIZE}px;
    box-sizing: border-box;
    border-radius: 50%;
  }
  .dot {
    background: rgba(22, 22, 22, 0.3);                   /* the player's #161616, translucent */
    border: 2px solid rgba(255, 255, 255, 0.92);
    box-shadow: 0 2px 8px rgba(1, 19, 41, 0.35);
  }
  .second { opacity: 0; }
  .ripple { border: 2px solid rgba(255, 255, 255, 0.9); }
</style>
<div class="hand"><div class="dot second"></div><div class="dot first"></div></div>`;

export class TourCursor extends HTMLElement {
  #x = 0; #y = 0;
  #running = new Set();
  #paused = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$hand = this.shadowRoot.querySelector('.hand');
    this.$first = this.shadowRoot.querySelector('.first');
    this.$second = this.shadowRoot.querySelector('.second');
  }

  get position() { return { x: this.#x, y: this.#y }; }

  // Every animation goes through here, so pause() and resume() reach all of them.
  #run(el, keyframes, options) {
    const a = el.animate(keyframes, { fill: 'forwards', ...options });
    this.#running.add(a);
    if (this.#paused) a.pause();
    const done = () => this.#running.delete(a);
    return a.finished.then(done, done);
  }

  wait(ms) { return this.#run(this, [{}, {}], { duration: ms, fill: 'none' }); }

  pause() { this.#paused = true; for (const a of this.#running) a.pause(); }
  resume() { this.#paused = false; for (const a of this.#running) a.play(); }

  // Stop everything and hide at once.
  reset() {
    this.#paused = false;
    for (const a of this.#running) a.cancel();
    this.#running.clear();
    for (const el of [this.$hand, this.$first, this.$second]) el.getAnimations().forEach(a => a.cancel());
    this.shadowRoot.querySelectorAll('.ripple').forEach(r => r.remove());
  }

  #at(x, y) { return `translate(${x}px, ${y}px)`; }

  show(x, y) {
    this.#x = x; this.#y = y;
    return this.#run(this.$hand, [
      { transform: `${this.#at(x, y)} scale(0.6)`, opacity: 0 },
      { transform: `${this.#at(x, y)} scale(1)`, opacity: 1 },
    ], { duration: 260, easing: 'ease-out' });
  }

  hide() {
    return this.#run(this.$hand, [
      { transform: `${this.#at(this.#x, this.#y)} scale(1)`, opacity: 1 },
      { transform: `${this.#at(this.#x, this.#y)} scale(0.6)`, opacity: 0 },
    ], { duration: 260, easing: 'ease-in' });
  }

  // Glide to a point. The duration grows a little with the distance.
  moveTo(x, y, ms) {
    const from = this.#at(this.#x, this.#y);
    const duration = ms ?? Math.min(900, 380 + Math.hypot(x - this.#x, y - this.#y) * 1.1);
    this.#x = x; this.#y = y;
    return this.#run(this.$hand, [{ transform: from, opacity: 1 }, { transform: this.#at(x, y), opacity: 1 }],
      { duration, easing: EASE });
  }

  #press(dots, down = true) {
    return Promise.all(dots.map(d => this.#run(d, [
      { transform: `scale(${down ? 1 : 0.82})`, background: `rgba(22, 22, 22, ${down ? 0.3 : 0.5})` },
      { transform: `scale(${down ? 0.82 : 1})`, background: `rgba(22, 22, 22, ${down ? 0.5 : 0.3})` },
    ], { duration: down ? 90 : 140, easing: 'ease-out' })));
  }

  #ripple(dots) {
    for (const d of dots) {
      const r = document.createElement('div');
      r.className = 'ripple';
      r.style.translate = getComputedStyle(d).translate;
      this.$hand.append(r);
      this.#run(r, [{ transform: 'scale(0.8)', opacity: 1 }, { transform: 'scale(2)', opacity: 0 }],
        { duration: 460, easing: 'ease-out' }).then(() => r.remove());
    }
  }

  // `action` runs at the moment the finger lands, so the app reacts in step with the tap.
  async tap(action, dots = [this.$first]) {
    await this.#press(dots, true);
    this.#ripple(dots);
    action?.();
    await this.#press(dots, false);
  }

  async doubleTap(action) {
    await this.tap();
    await this.wait(70);
    await this.tap(action);
  }

  // Two fingers side by side, spread `gap` px apart.
  async #twoFingers(gap, ms = 180) {
    await this.#run(this.$second, [{ opacity: 0, translate: '0 0' }, { opacity: 1, translate: `${gap}px 0` }],
      { duration: ms, easing: 'ease-out' });
  }
  async #oneFinger(ms = 180) {
    await this.#run(this.$second, [{ opacity: 1 }, { opacity: 0, translate: '0 0' }], { duration: ms, easing: 'ease-in' });
  }

  async twoFingerDoubleTap(action) {
    await this.#twoFingers(34);
    const both = [this.$first, this.$second];
    await this.tap(undefined, both);
    await this.wait(70);
    await this.tap(action, both);
    await this.wait(120);
    await this.#oneFinger();
  }

  // Pinch out: the fingers land together and spread apart. onFrame(t) gets 0 … 1 as they move.
  async pinch(spread, ms, onFrame) {
    await this.#twoFingers(24, 160);
    await this.#press([this.$first, this.$second], true);
    const start = 24;
    const move = this.#run(this.$second, [{ translate: `${start}px 0` }, { translate: `${start + spread}px 0` }],
      { duration: ms, easing: EASE });
    const lead = this.#run(this.$first, [{ translate: '0 0' }, { translate: `${-spread / 2}px 0` }],
      { duration: ms, easing: EASE });
    this.#follow(ms, onFrame);
    await Promise.all([move, lead]);
    await this.#press([this.$first, this.$second], false);
    await this.#run(this.$first, [{ translate: `${-spread / 2}px 0` }, { translate: '0 0' }], { duration: 160, easing: 'ease-in' });
    await this.#oneFinger(120);
  }

  // Press, move by (dx, dy) and lift. onFrame(t) gets 0 … 1 as the finger moves.
  async drag(dx, dy, ms, onFrame) {
    await this.#press([this.$first], true);
    const moving = this.moveTo(this.#x + dx, this.#y + dy, ms);
    this.#follow(ms, onFrame);
    await moving;
    await this.#press([this.$first], false);
  }

  // Call onFrame with the eased progress of a motion of `ms`, honouring pause().
  #follow(ms, onFrame) {
    if (!onFrame) return;
    const clock = this.animate([{}, {}], { duration: ms, easing: EASE });
    this.#running.add(clock);
    if (this.#paused) clock.pause();
    const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;   // ease-in-out, close to EASE
    const tick = () => {
      if (clock.playState === 'idle') return;
      const t = Math.min(1, (clock.currentTime ?? 0) / ms);
      onFrame(ease(t));
      if (clock.playState !== 'finished') requestAnimationFrame(tick);
      else this.#running.delete(clock);
    };
    requestAnimationFrame(tick);
  }
}

customElements.define('tour-cursor', TourCursor);
