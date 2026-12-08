// The guided tour: plays the steps in data/tour.json, moving <tour-cursor> through the real
// prototype in step with the narration.
//
// Timing runs on a clock that can be paused. For now each step lasts its placeholder `duration`
// (seconds); once the voice-over exists, the clock will follow the audio instead.
//
// A step's actions each start `at` seconds into the step. A cursor action that's still moving
// when the next one is due finishes first, so the cursor never jumps. Action types:
//   show  target            cursor appears there         hide                cursor fades out
//   point target            cursor glides there          wait  ms            hold the queue
//   tap   target            glides there and taps it     doubletap  map@x,y  zoom in there
//   twofingertap map@x,y    zoom out there               pinch map@x,y to   pinch to zoom `to`
//   drag  map@x,y dx dy     pan the map                  flick panel dx      switch the booth list
//   call  fn                run an app function (from the app's `actions`)
// Targets are names the app resolves to elements (see index.html), or "map@x,y" for a point in
// the floor plan image, in its own px. `offset: [x, y]` nudges the cursor from the target's center.

export class Tour {
  #steps; #cursor; #player; #screen; #app;
  #t = 0;               // ms played
  #total = 0;
  #queue = [];          // { time, action } not started yet, in order
  #chain = Promise.resolve();
  #state = 'idle';      // idle | playing | paused | ended
  #last = 0;
  #run = 0;             // bumped on stop, so a running chain knows it's stale

  constructor({ steps, cursor, player, screen, app }) {
    this.#steps = steps;
    this.#cursor = cursor;
    this.#player = player;
    this.#screen = screen;
    this.#app = app;
    this.#total = steps.reduce((sum, s) => sum + s.duration * 1000, 0);
    player.addEventListener('toggle', () => this.toggle());
    // A real touch on the prototype (not the tour's own clicks) pauses the tour.
    screen.addEventListener('pointerdown', e => {
      if (e.isTrusted && this.#state === 'playing' && !e.composedPath().includes(player)) this.pause();
    }, true);
  }

  get state() { return this.#state; }

  toggle() { this.#state === 'playing' ? this.pause() : this.play(); }

  play() {
    if (this.#state === 'playing') return;
    if (this.#state === 'idle' || this.#state === 'ended') this.#start();
    else this.#cursor.resume();
    this.#state = 'playing';
    this.#player.setAttribute('playing', '');
    this.#last = performance.now();
    requestAnimationFrame(now => this.#tick(now));
  }

  pause() {
    if (this.#state !== 'playing') return;
    this.#state = 'paused';
    this.#cursor.pause();
    this.#player.removeAttribute('playing');
  }

  stop() {
    this.#run++;
    this.#state = 'idle';
    this.#cursor.reset();
    this.#player.removeAttribute('playing');
    this.#player.setAttribute('progress', 0);
  }

  #start() {
    this.#run++;
    this.#cursor.reset();
    this.#app.reset();
    this.#t = 0;
    this.#chain = Promise.resolve();
    let offset = 0;
    this.#queue = [];
    for (const step of this.#steps) {
      for (const action of step.actions ?? []) this.#queue.push({ time: offset + action.at * 1000, action });
      offset += step.duration * 1000;
    }
    this.#queue.sort((a, b) => a.time - b.time);
  }

  #tick(now) {
    if (this.#state !== 'playing') return;
    this.#t += now - this.#last;
    this.#last = now;
    while (this.#queue.length && this.#queue[0].time <= this.#t) this.#enqueue(this.#queue.shift().action);
    this.#player.setAttribute('progress', Math.min(1, this.#t / this.#total));
    if (this.#t >= this.#total) return this.#end();
    requestAnimationFrame(n => this.#tick(n));
  }

  async #end() {
    await this.#chain;
    this.#state = 'ended';
    this.#player.removeAttribute('playing');
    this.#player.setAttribute('progress', 1);
  }

  #enqueue(action) {
    const run = this.#run;
    this.#chain = this.#chain
      .then(() => run === this.#run && this.#do(action))
      .catch(err => console.warn('Tour action skipped:', action, err));
  }

  // ---- actions -------------------------------------------------------------------------------

  // Client point → cursor coordinates (px from the screen's top-left).
  #local({ x, y }) {
    const r = this.#screen.getBoundingClientRect();
    return { x: x - r.left, y: y - r.top };
  }

  // A target as a client point (and the element, when it is one).
  #resolve(target, { offset: [dx, dy] = [0, 0] } = {}) {
    const at = /^map@(-?[\d.]+),(-?[\d.]+)$/.exec(target ?? '');
    if (at) {
      const p = this.#app.map.clientPoint(Number(at[1]), Number(at[2]));
      if (!p) throw new Error(`no map for ${target}`);
      return { x: p.x + dx, y: p.y + dy };
    }
    const el = this.#app.target(target);
    if (!el) throw new Error(`target not found: ${target}`);
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 + dx, y: r.top + r.height / 2 + dy, el };
  }

  async #glide(target, opts) {
    const p = this.#resolve(target, opts);
    const l = this.#local(p);
    await this.#cursor.moveTo(l.x, l.y);
    return this.#resolve(target, opts);      // the target may have moved while the cursor did
  }

  async #do(a) {
    const c = this.#cursor, map = this.#app.map;
    switch (a.do) {
      case 'show': {
        const p = a.target ? this.#local(this.#resolve(a.target, a)) : { x: this.#screen.clientWidth / 2, y: this.#screen.clientHeight * 0.62 };
        return c.show(p.x, p.y);
      }
      case 'hide': return c.hide();
      case 'wait': return c.wait(a.ms);
      case 'point': return this.#glide(a.target, a);
      case 'tap': {
        const p = await this.#glide(a.target, a);
        return c.tap(() => p.el?.click());
      }
      case 'doubletap': {
        const p = await this.#glide(a.target, a);
        return c.doubleTap(() => map.zoomStep(1, p.x, p.y));
      }
      case 'twofingertap': {
        const p = await this.#glide(a.target, a);
        return c.twoFingerDoubleTap(() => map.zoomStep(-1, p.x, p.y));
      }
      case 'pinch': {
        const p = await this.#glide(a.target, a);
        const from = map.zoom;
        return c.pinch(a.spread ?? 70, a.ms ?? 900, t => map.zoomAround(from + (a.to - from) * t, p.x, p.y));
      }
      case 'drag': {
        await this.#glide(a.target, a);
        let done = 0;
        return c.drag(a.dx, a.dy ?? 0, a.ms ?? 800, t => { map.panBy((t - done) * a.dx, (t - done) * (a.dy ?? 0)); done = t; });
      }
      case 'flick': {
        await this.#glide(a.target, a);
        await c.drag(a.dx, 0, a.ms ?? 240);
        return this.#app.actions[a.then]?.();
      }
      case 'call': return this.#app.actions[a.fn]?.(a);
      default: throw new Error(`unknown action ${a.do}`);
    }
  }
}
