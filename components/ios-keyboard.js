// <ios-keyboard> — a stand-in for the iPhone keyboard (Figma "Keyboard", node 3409:91089: the iOS 27
// lowercase letters layout with the emoji and mic buttons below). The prototype runs in a drawn
// phone on a desktop screen, where focusing a field brings up no keyboard, so this one slides up
// instead. On a real phone (the page drops the frame there) it stays hidden and iOS shows its own.
//
// The keys type into `target` (an <input>) and fire `input` events on it; shift capitalises the next
// letter, delete removes the last character, return closes the keyboard. 123, emoji and mic do
// nothing. Tapping a key doesn't take the focus from the field.
//
// Properties:
//   target   the input the keys type into
//
// Attributes:
//   up       boolean; the keyboard is showing
//
// Events (bubble, composed):
//   done     the return key was tapped

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

const icon = (w, h, d, extra = '') =>
  `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" stroke-width="1.6"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const ICONS = {
  shift: icon(22, 20, '<path d="M11 2 2 11h5v7h8v-7h5Z"/>'),
  delete: icon(26, 18, '<path d="M8 1h15a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8L1 9Z"/><path d="m12 5.5 7 7M19 5.5l-7 7"/>'),
  return: icon(22, 16, '<path d="M20 1v7a3 3 0 0 1-3 3H2"/><path d="m6 6-4 5 4 5"/>'),
  emoji: icon(28, 28, '<circle cx="14" cy="14" r="12.2"/><path d="M8.6 16.5a6 6 0 0 0 10.8 0"/>' +
    '<circle cx="10" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="18" cy="11" r="1.1" fill="currentColor" stroke="none"/>', 'stroke-width="1.8"'),
  mic: icon(18, 26, '<rect x="5" y="1" width="8" height="15" rx="4"/><path d="M1 12a8 8 0 0 0 16 0M9 20v5"/>', 'stroke-width="1.8"'),
};

const key = (k, cls = 'letter', label = k) => `<button class="key ${cls}" type="button" tabindex="-1" data-key="${k}" aria-label="${label}">${ICONS[k] ?? k}</button>`;

const template = document.createElement('template');
template.innerHTML = `
<style>
  :host {
    position: absolute; left: 0; right: 0; bottom: 0;
    z-index: 1;
    height: 331px;                                        /* Figma: 48 + 205 keys + 78 buttons */
    box-sizing: border-box;
    padding-top: 47px;                                    /* 48 minus the 1px border */
    border-radius: 40px;                                  /* no token: the screen's corners */
    background: rgba(237, 242, 250, 0.8);                 /* no token: #edf2fa at 80% */
    border: 1px solid var(--surface-base-primary-default);
    box-shadow: 0 -8px 16px 0 rgba(3, 45, 96, 0.08);      /* no token */
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    color: #000;                                          /* no token: iOS key labels */
    font-family: -apple-system, system-ui, sans-serif;
    transform: translateY(calc(100% + 16px));
    transition: transform 260ms cubic-bezier(0.2, 0.9, 0.2, 1);
    user-select: none; -webkit-user-select: none;
  }
  :host([up]) { transform: none; }
  @media (max-width: 500px), (hover: none) and (pointer: coarse) { :host { display: none; } }   /* iOS's own */
  @media (prefers-reduced-motion: reduce) { :host { transition: none; } }
  .keys { height: 205px; padding: 0 5px; display: flex; flex-direction: column; gap: 12px; box-sizing: border-box; }
  .row { display: flex; gap: 6px; height: 42px; justify-content: center; }
  .key {
    all: unset;
    flex: 0 0 33px;
    display: grid; place-items: center;
    border-radius: 8.5px;
    background: #fff;
    box-shadow: 0 1px 0 rgba(0, 0, 0, 0.18);
    font-size: 23px; line-height: 1;
    cursor: pointer;
  }
  .key:active { background: #d6dbe3; }
  .letter { padding-bottom: 3px; box-sizing: border-box; }
  .row.second { padding: 0 19px; }
  .shift, .delete { flex-basis: 45px; }
  .shift { margin-right: auto; }
  .delete { margin-left: auto; }
  .shift.on { color: var(--content-accent-primary-default); }
  .modes { flex-basis: 92px; font-size: 16px; }
  .space { flex: 1; }
  .return { flex-basis: 93px; }
  .bottom { height: 78px; display: flex; justify-content: space-between; align-items: center; padding: 0 30px 14px; box-sizing: border-box; }
  .bottom .key { all: unset; display: grid; place-items: center; width: 36px; height: 36px; cursor: pointer; color: #1c1c1e; }
</style>
<div class="keys">
  <div class="row">${[...ROWS[0]].map(k => key(k)).join('')}</div>
  <div class="row second">${[...ROWS[1]].map(k => key(k)).join('')}</div>
  <div class="row">${key('shift', 'shift', 'Shift')}${[...ROWS[2]].map(k => key(k)).join('')}${key('delete', 'delete', 'Delete')}</div>
  <div class="row">${key('123', 'modes', 'Numbers')}${key(' ', 'space', 'Space')}${key('return', 'return', 'Search')}</div>
</div>
<div class="bottom">${key('emoji', 'emoji', 'Emoji')}${key('mic', 'mic', 'Dictate')}</div>`;

export class IosKeyboard extends HTMLElement {
  target = null;
  #shift = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(document.importNode(template.content, true));
    this.$shift = this.shadowRoot.querySelector('.shift');
    // Keep the focus (and the caret) in the field while keys are tapped.
    this.addEventListener('pointerdown', e => e.preventDefault());
    this.addEventListener('mousedown', e => e.preventDefault());
    this.shadowRoot.addEventListener('click', e => {
      const k = e.target.closest('[data-key]')?.dataset.key;
      if (k) this.#press(k);
    });
  }

  #press(k) {
    const input = this.target;
    if (!input) return;
    if (k === 'shift') { this.#setShift(!this.#shift); return; }
    if (k === 'return') { this.dispatchEvent(new CustomEvent('done', { bubbles: true, composed: true })); return; }
    if (k === 'delete') input.value = input.value.slice(0, -1);
    else if (k.length === 1) {
      input.value += this.#shift ? k.toUpperCase() : k;
      this.#setShift(false);
    } else return;                                        // 123, emoji, mic
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }

  #setShift(on) {
    this.#shift = on;
    this.$shift.classList.toggle('on', on);
    for (const b of this.shadowRoot.querySelectorAll('.letter')) b.textContent = on ? b.dataset.key.toUpperCase() : b.dataset.key;
  }
}

customElements.define('ios-keyboard', IosKeyboard);
