// A thin scrollbar for a sheet's scrolling list (Figma "Scrollbar", node 3409:92477): a 4px rounded
// line in #cbd8ea, 6px in from the sheet's right edge. It's hidden until the list scrolls, then fades
// out shortly after scrolling stops, like iOS. The browser's own scrollbar is turned off.
//
// The thumb runs from the top of the list (the scroller's top padding, which keeps rows clear of
// a fixed header) to `bottom` px above the scroller's bottom edge, and is placed in the scroller's
// parent, which must be positioned.

const FADE_OUT_AFTER = 700;   // ms after the last scroll

export function attachScrollbar(scroller, { bottom = 16, right = 6 } = {}) {
  scroller.style.scrollbarWidth = 'none';                 // the thin one replaces it
  const thumb = document.createElement('div');
  thumb.setAttribute('aria-hidden', 'true');
  Object.assign(thumb.style, {
    position: 'absolute',
    right: `${right}px`,
    top: '0',
    width: '4px',
    borderRadius: '2px',
    background: '#cbd8ea',                                /* no token: Figma stroke */
    opacity: '0',
    transition: 'opacity 400ms ease',
    pointerEvents: 'none',
    zIndex: '2',
  });
  scroller.parentNode.append(thumb);

  let timer = 0;
  const place = () => {
    const { scrollTop, scrollHeight, clientHeight } = scroller;
    const range = scrollHeight - clientHeight;
    if (range <= 0) return false;
    const top = scroller.offsetTop + parseFloat(getComputedStyle(scroller).paddingTop);
    const track = scroller.offsetTop + clientHeight - bottom - top;
    const length = Math.max(32, track * (clientHeight / scrollHeight));
    thumb.style.height = `${length}px`;
    thumb.style.transform = `translateY(${top + (track - length) * Math.min(1, Math.max(0, scrollTop / range))}px)`;
    return true;
  };
  scroller.addEventListener('scroll', () => {
    if (!place()) return;
    thumb.style.transition = 'opacity 150ms ease';
    thumb.style.opacity = '1';
    clearTimeout(timer);
    timer = setTimeout(() => {
      thumb.style.transition = 'opacity 400ms ease';
      thumb.style.opacity = '0';
    }, FADE_OUT_AFTER);
  }, { passive: true });
}
