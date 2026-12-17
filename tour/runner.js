// The guided tour: plays the steps in data/tour.json, moving <tour-cursor> through the real
// prototype in step with the narration.
//
// Each step plays its voice-over clip (`audio`) and lasts `duration` seconds. While the clip plays,
// the clock follows the clip, so a slow load or a stall holds the cursor too; after the clip ends
// the clock runs on to the end of the step. Without a clip (or if the browser blocks it) the clock
// just runs on its own. Pausing pauses both.
//
// An action starts on a spoken word: `word` (as in the step's text), `nth` (which time that word
// is said in the step, from 1) and `delay` (seconds after the word starts). The word times come
// from assets/tour/timings.json, made by tools/voice-over.mjs. A cursor that has to travel leaves
// `lead` seconds (default 0.6) early, so it arrives, or taps, on the word. `at` (seconds into the
// step) is the fallback when there are no timings or the word isn't found.
//
// A cursor action that's still moving when the next one is due finishes first, so the cursor
// never jumps. Action types:
//   show  target            cursor appears there         hide                cursor fades out
//   point target            cursor glides there          wait  ms            hold the queue
//   tap   target            glides there and taps it     doubletap  map@x,y  zoom in there
//   twofingertap map@x,y    zoom out there               pinch map@x,y to   pinch to zoom `to`
//   drag  map@x,y dx dy     pan the map                  flick panel dx      switch the booth list
//   call  fn                run an app function (from the app's `actions`)
// Targets are names the app resolves to elements (see index.html), or "map@x,y" for a point in
// the floor plan image, in its own px. `offset: [x, y]` nudges the cursor from the target's center.
//
// `rate` (1 or 2) speeds up the clock, the voice-over and the cursor's glides. The cursor's own
// animations (taps, pinches, drags) keep their speed.

const GLIDES = new Set(['point', 'tap', 'doubletap', 'twofingertap', 'pinch', 'drag', 'flick']);
const LEAD = 0.6;
const token = w => w.toLowerCase().replace(/[^a-z0-9-]/g, '');

// Fires `end` when the last step has played.
export class Tour extends EventTarget {
  #steps; #cursor; #player; #screen; #app; #timings;
  #t = 0;               // ms played
  #total = 0;
  #starts = [];         // ms at which each step starts
  #i = -1;              // the step playing
  #audio = new Audio();
  #muted = false;       // the clip can't play: run on the clock alone
  #queue = [];          // { time, action, move } not started yet, in order
  #chain = Promise.resolve();
  #state = 'idle';      // idle | playing | paused | ended
  #last = 0;
  #run = 0;             // bumped on stop, so a running chain knows it's stale
  #rate = 1;            // playback speed

  constructor({ steps, timings = {}, cursor, player, screen, app }) {
    super();
    this.#steps = steps;
    this.#timings = timings;
    this.#cursor = cursor;
    this.#player = player;
    this.#screen = screen;
    this.#app = app;
    for (const s of steps) { this.#starts.push(this.#total); this.#total += s.duration * 1000; }
    this.#audio.preload = 'auto';
    this.#audio.addEventListener('error', () => { if (this.#audio.getAttribute('src')) this.#muted = true; });
    player.addEventListener('toggle', () => this.toggle());
    // A real touch on the prototype (not the tour's own clicks) pauses the tour.
    screen.addEventListener('pointerdown', e => {
      if (e.isTrusted && this.#state === 'playing' && !e.composedPath().includes(player)) this.pause();
    }, true);
  }

  get state() { return this.#state; }
  get duration() { return this.#total / 1000; }     // seconds

  get rate() { return this.#rate; }
  set rate(r) {
    this.#rate = r;
    this.#audio.defaultPlaybackRate = r;               // kept when the next clip loads
    this.#audio.playbackRate = r;
  }

  toggle() { this.#state === 'playing' ? this.pause() : this.play(); }

  play() {
    if (this.#state === 'playing') return;
    if (this.#state === 'idle' || this.#state === 'ended') this.#start();
    else { this.#cursor.resume(); if (this.#clipPlaying()) this.#playClip(); }
    this.#state = 'playing';
    this.#player.setAttribute('playing', '');
    this.#last = performance.now();
    requestAnimationFrame(now => this.#tick(now));
  }

  pause() {
    if (this.#state !== 'playing') return;
    this.#state = 'paused';
    this.#cursor.pause();
    this.#audio.pause();
    this.#player.removeAttribute('playing');
  }

  stop() {
    this.#run++;
    this.#state = 'idle';
    this.#cursor.reset();
    this.#audio.pause();
    this.#player.removeAttribute('playing');
    this.#player.setAttribute('progress', 0);
  }

  // Stop and put the screen back the way the tour starts.
  rewind() {
    this.stop();
    this.#app.reset();
  }

  #start() {
    this.#run++;
    this.#cursor.reset();
    this.#app.reset();
    this.#t = 0;
    this.#chain = Promise.resolve();
    this.#queue = [];
    this.#steps.forEach((step, i) => {
      for (const action of step.actions ?? []) {
        const { time, move } = this.#when(step, action);
        this.#queue.push({ time: this.#starts[i] + time * 1000, action, move });
      }
    });
    this.#queue.sort((a, b) => a.time - b.time);
    this.#muted = false;
    this.#enter(0);     // starts the first clip inside the Play click, which browsers require
  }

  // When an action starts (seconds into its step), and how long its cursor move takes (ms).
  #when(step, a) {
    const words = this.#timings[step.id]?.words;
    if (a.word && words) {
      const want = token(a.word);
      const hit = words.filter(w => token(w.word) === want)[(a.nth ?? 1) - 1];
      if (hit) {
        const time = hit.start + (a.delay ?? 0);
        if (!GLIDES.has(a.do)) return { time };
        const lead = Math.min(a.lead ?? LEAD, time);
        return { time: time - lead, move: lead > 0.15 ? lead * 1000 : undefined };
      }
      console.warn(`Tour: "${a.word}" not found in ${step.id}, using at`);
    }
    return { time: a.at ?? 0 };
  }

  // Step i starts: play its clip.
  #enter(i) {
    this.#i = i;
    const src = this.#steps[i].audio;
    this.#audio.pause();
    if (!src) return this.#audio.removeAttribute('src');
    this.#audio.src = src;
    this.#playClip();
  }

  #playClip() {
    if (this.#muted) return;
    this.#audio.play().catch(err => {
      if (err.name === 'AbortError') return;   // a newer clip replaced it
      console.warn('Tour: voice-over could not play, running without it.', err);
      this.#muted = true;
    });
  }

  // The current step's clip is loaded or playing and hasn't finished: the clock follows it.
  #clipPlaying() {
    return !this.#muted && this.#audio.getAttribute('src') && !this.#audio.ended;
  }

  #tick(now) {
    if (this.#state !== 'playing') return;
    const start = this.#starts[this.#i];
    if (this.#clipPlaying()) this.#t = Math.max(this.#t, start + this.#audio.currentTime * 1000);
    else this.#t += (now - this.#last) * this.#rate;
    this.#last = now;
    while (this.#i + 1 < this.#steps.length && this.#t >= this.#starts[this.#i + 1]) {
      this.#t = this.#starts[this.#i + 1];
      this.#enter(this.#i + 1);
    }
    while (this.#queue.length && this.#queue[0].time <= this.#t) this.#enqueue(this.#queue.shift());
    this.#player.setAttribute('progress', Math.min(1, this.#t / this.#total));
    if (this.#t >= this.#total) return this.#end();
    requestAnimationFrame(n => this.#tick(n));
  }

  async #end() {
    const run = this.#run;
    await this.#chain;
    if (run !== this.#run) return;
    this.#state = 'ended';
    this.#player.removeAttribute('playing');
    this.#player.setAttribute('progress', 1);
    this.dispatchEvent(new Event('end'));
  }

  #enqueue({ action, move }) {
    const run = this.#run;
    this.#chain = this.#chain
      .then(() => run === this.#run && this.#do(action, move))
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

  async #glide(target, opts, ms) {
    const p = this.#resolve(target, opts);
    const l = this.#local(p);
    await this.#cursor.moveTo(l.x, l.y, ms && ms / this.#rate);
    return this.#resolve(target, opts);      // the target may have moved while the cursor did
  }

  async #do(a, move) {
    const c = this.#cursor, map = this.#app.map;
    switch (a.do) {
      case 'show': {
        const p = a.target ? this.#local(this.#resolve(a.target, a)) : { x: this.#screen.clientWidth / 2, y: this.#screen.clientHeight * 0.62 };
        return c.show(p.x, p.y);
      }
      case 'hide': return c.hide();
      case 'wait': return c.wait(a.ms);
      case 'point': return this.#glide(a.target, a, move);
      case 'tap': {
        const p = await this.#glide(a.target, a, move);
        return c.tap(() => p.el?.click());
      }
      case 'doubletap': {
        const p = await this.#glide(a.target, a, move);
        return c.doubleTap(() => map.zoomStep(1, p.x, p.y));
      }
      case 'twofingertap': {
        const p = await this.#glide(a.target, a, move);
        return c.twoFingerDoubleTap(() => map.zoomStep(-1, p.x, p.y));
      }
      case 'pinch': {
        const p = await this.#glide(a.target, a, move);
        const from = map.zoom;
        return c.pinch(a.spread ?? 70, a.ms ?? 900, t => map.zoomAround(from + (a.to - from) * t, p.x, p.y));
      }
      case 'drag': {
        await this.#glide(a.target, a, move);
        let done = 0;
        return c.drag(a.dx, a.dy ?? 0, a.ms ?? 800, t => { map.panBy((t - done) * a.dx, (t - done) * (a.dy ?? 0)); done = t; });
      }
      case 'flick': {
        await this.#glide(a.target, a, move);
        await c.drag(a.dx, 0, a.ms ?? 240);
        return this.#app.actions[a.then]?.();
      }
      case 'call': return this.#app.actions[a.fn]?.(a);
      default: throw new Error(`unknown action ${a.do}`);
    }
  }
}
