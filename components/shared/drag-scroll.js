// Sideways scrolling for a row of chips that runs past the screen edge (the Explore sheet's
// categories, the interactive map's quick links). Touch and trackpads scroll it natively. With a
// mouse, drag it, or use the wheel: vertical wheel movement scrolls the row sideways.
//
// The row's CSS needs `overflow-x: auto` and `touch-action: pan-x`; while a drag is on it has the
// class `dragging`. Returns `wasDrag()`: true right after a drag ended, so the click that ends it
// can be ignored (call it from the row's click handler).

export function attachDragScroll(row) {
  let drag = null;
  let dragged = false;
  row.style.cursor = 'grab';
  row.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, left: row.scrollLeft, moved: false };
    dragged = false;
  });
  row.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 5) return;            // small wobbles still count as a tap
    if (!drag.moved) {
      drag.moved = true;
      row.setPointerCapture(e.pointerId);
      row.classList.add('dragging');
      row.style.cursor = 'grabbing';
    }
    row.scrollLeft = drag.left - dx;
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    dragged = drag.moved;
    drag = null;
    row.classList.remove('dragging');
    row.style.cursor = 'grab';
  };
  row.addEventListener('pointerup', end);
  row.addEventListener('pointercancel', end);
  row.addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;    // sideways already: native
    const max = row.scrollWidth - row.clientWidth;
    if (max <= 0) return;
    e.preventDefault();
    row.scrollLeft = Math.min(max, Math.max(0, row.scrollLeft + e.deltaY));
  }, { passive: false });
  return () => { const was = dragged; dragged = false; return was; };
}
