// Swipe-down-to-dismiss for bottom sheets. Dragging `handle` moves `sheet` down through the
// --drag custom property; a long or fast enough swipe calls `onDismiss`.
// The sheet's CSS needs `transform: translateY(var(--drag, 0px))` when open and a
// `.dragging { transition: none }` rule.

export function attachSheetDrag(handle, sheet, onDismiss) {
  let drag = null;
  handle.addEventListener('pointerdown', e => {
    handle.setPointerCapture(e.pointerId);
    drag = { y: e.clientY, dy: 0, t: e.timeStamp };
    sheet.classList.add('dragging');
  });
  handle.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.dy = Math.max(0, e.clientY - drag.y);
    sheet.style.setProperty('--drag', `${drag.dy}px`);
  });
  const end = e => {
    if (!drag) return;
    const { dy, t } = drag;
    drag = null;
    sheet.classList.remove('dragging');
    sheet.style.removeProperty('--drag');
    const fast = dy / Math.max(1, e.timeStamp - t) > 0.5;
    if (dy > 80 || (fast && dy > 20)) onDismiss();
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
}
