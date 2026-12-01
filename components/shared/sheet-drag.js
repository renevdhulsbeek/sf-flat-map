// Swipes on a bottom sheet's handle. Dragging down moves `sheet` through the --drag custom
// property; a long or fast enough swipe down calls `onDismiss`. A flick up calls `onExpand`
// when given (the sheet doesn't follow the finger upwards).
// The sheet's CSS needs `transform: translateY(var(--drag, 0px))` when open and a
// `.dragging { transition: none }` rule.

export function attachSheetDrag(handle, sheet, onDismiss, onExpand) {
  let drag = null;
  handle.addEventListener('pointerdown', e => {
    handle.setPointerCapture(e.pointerId);
    drag = { y: e.clientY, dy: 0, raw: 0, t: e.timeStamp };
    sheet.classList.add('dragging');
  });
  handle.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.raw = e.clientY - drag.y;
    drag.dy = Math.max(0, drag.raw);
    sheet.style.setProperty('--drag', `${drag.dy}px`);
  });
  const end = e => {
    if (!drag) return;
    const { dy, raw, t } = drag;
    drag = null;
    sheet.classList.remove('dragging');
    sheet.style.removeProperty('--drag');
    const speed = Math.abs(raw) / Math.max(1, e.timeStamp - t);
    if (dy > 80 || (speed > 0.5 && dy > 20)) onDismiss();
    else if (onExpand && raw < -30) onExpand();
  };
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
}
