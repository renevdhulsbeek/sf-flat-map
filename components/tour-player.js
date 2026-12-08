// <tour-player> — the mini player that starts the guided tour (Figma node 2399:1923).
// A 24px play/pause button with a progress track to its right.
//
// Attributes:
//   playing    boolean; shows the pause glyph (otherwise play)
//   progress   0 … 1, how much of the tour has played
//
// Events:
//   toggle     the button was pressed

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host { display: flex; align-items: center; gap: 8px; height: 24px; }
  button {
    all: unset;
    box-sizing: border-box;
    flex: none;
    width: 24px; height: 24px;
    display: grid; place-items: center;
    border-radius: 99px;
    background: #161616;                                  /* no token: Figma fill */
    color: #fff;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: transform 120ms ease;
  }
  button:active { transform: scale(0.9); }
  button:focus-visible { outline: 2px solid var(--border-accent-primary); outline-offset: 2px; }
  /* Stand-ins for the SF Symbols play.fill and pause.fill at 13px. */
  .play { margin-left: 2px; }
  :host([playing]) .play, :host(:not([playing])) .pause { display: none; }
  /* Track: 2px lines with round caps, light grey with the played part dark (Figma Track / Playing). */
  .track {
    position: relative;
    flex: 1;
    height: 2px;
    border-radius: 1px;
    background: #e4eaf2;                                  /* no token: Figma stroke */
  }
  .played {
    position: absolute; left: 0; top: 0; bottom: 0;
    width: calc(var(--progress, 0) * 100%);
    min-width: 2px;
    border-radius: 1px;
    background: #161616;                                  /* no token: Figma stroke */
  }
  :host(:not([playing])) .played { opacity: var(--started, 0); }
</style>
<button type="button" aria-label="Play the guided tour">
  <svg class="play" width="9" height="11" viewBox="0 0 9 11" aria-hidden="true"><path d="M1.6.2C.9-.2 0 .3 0 1.1v8.8c0 .8.9 1.3 1.6.9l6.9-4.4c.6-.4.6-1.3 0-1.7z" fill="currentColor"/></svg>
  <svg class="pause" width="9" height="10" viewBox="0 0 9 10" aria-hidden="true"><rect width="3" height="10" rx="1" fill="currentColor"/><rect x="6" width="3" height="10" rx="1" fill="currentColor"/></svg>
</button>
<div class="track" role="progressbar" aria-label="Tour progress" aria-valuemin="0" aria-valuemax="100"><div class="played"></div></div>`;

export class TourPlayer extends HTMLElement {
  static observedAttributes = ['playing', 'progress'];

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$button = this.shadowRoot.querySelector('button');
    this.$track = this.shadowRoot.querySelector('.track');
    this.$button.addEventListener('click', () => this.dispatchEvent(new CustomEvent('toggle')));
  }

  attributeChangedCallback() {
    const playing = this.hasAttribute('playing');
    const progress = Math.min(1, Math.max(0, Number(this.getAttribute('progress')) || 0));
    this.$button.setAttribute('aria-label', playing ? 'Pause the guided tour' : progress > 0 ? 'Resume the guided tour' : 'Play the guided tour');
    this.style.setProperty('--progress', progress);
    this.style.setProperty('--started', progress > 0 ? 1 : 0);   // before the first play, the track is empty
    this.$track.setAttribute('aria-valuenow', Math.round(progress * 100));
  }
}

customElements.define('tour-player', TourPlayer);
