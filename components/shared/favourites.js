// The favourite button on the place and booth sheets and the session cards (Figma Favorite, 3708:5915
// off and 3708:5912 selected): an outlined heart that fills pink when selected. What's switched on or
// off is remembered until the page reloads, and shared: a booth favourited in one sheet is on in the
// other.
//
// Put favouriteStyles in the shadow styles, favouriteHeart in a <button aria-label="Favourite">, and
// call showFavourite(button, key, start) to show its state: `key` is a place or booth id, or a
// session object, and `start` its state until it's tapped. toggleFavourite(button) flips it; switching
// it on throws a little confetti out from the heart (not with reduced motion).

export { favouriteHeart } from './icons.js';

export const favouriteStyles = `
  .heart { fill: none; stroke: #33373d; }                 /* no token: Figma stroke */
  [aria-pressed="true"] > .heart { fill: #f3367e; stroke: none; }   /* no token: Figma fill */
  button:has(> .heart) { position: relative; }
  .confetti { position: absolute; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; }
  .confetti i { position: absolute; border-radius: 25%; background: #f3367e; opacity: 0; }   /* no token: as the heart */
`;

// The burst: a few small rounded squares of different sizes that move straight out from the heart's
// center, turning as they go, and fade away. They keep their shape: no skewing or scaling. Evenly
// spread with a little chance, so no two bursts are the same.
const CONFETTI = { count: 9, near: 20, far: 34, small: 2.5, large: 6, duration: 500 };   // px and ms

function confetti(button) {
  button.querySelector('.confetti')?.remove();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { count, near, far, small, large, duration } = CONFETTI;
  const between = (a, b) => a + Math.random() * (b - a);
  const burst = document.createElement('span');
  burst.className = 'confetti';
  burst.setAttribute('aria-hidden', 'true');
  button.append(burst);
  const flights = Array.from({ length: count }, (_, i) => {
    const piece = burst.appendChild(document.createElement('i'));
    const size = between(small, large);
    Object.assign(piece.style, { width: `${size}px`, height: `${size}px`, left: `${-size / 2}px`, top: `${-size / 2}px` });
    const angle = ((i + between(-0.3, 0.3)) / count) * 2 * Math.PI, reach = between(near, far);
    const start = between(0, 90), turn = between(120, 270) * (Math.random() < 0.5 ? -1 : 1);   // degrees, either way round
    const move = piece.animate(
      { translate: ['0 0', `${Math.cos(angle) * reach}px ${Math.sin(angle) * reach}px`], rotate: [`${start}deg`, `${start + turn}deg`] },
      { duration, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' });
    piece.animate({ opacity: [1, 1, 0], offset: [0, 0.4, 1] }, { duration });
    return move.finished;
  });
  Promise.allSettled(flights).then(() => burst.remove());
}

const states = new Map();
const keys = new WeakMap();      // button → what it stands for

export function showFavourite(button, key, start = false) {
  keys.set(button, key);
  button.setAttribute('aria-pressed', String(states.get(key) ?? start));
}

export function toggleFavourite(button) {
  const on = button.getAttribute('aria-pressed') !== 'true';
  states.set(keys.get(button), on);
  button.setAttribute('aria-pressed', String(on));
  if (on) confetti(button); else button.querySelector('.confetti')?.remove();
}
