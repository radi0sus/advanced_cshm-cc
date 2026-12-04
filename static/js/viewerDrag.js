// viewerDrag.js
// Makes the floating 3D viewer (#panel-viewer) movable by dragging its header.
// Non-module version for direct file:// usage via open index.html.
//
// - Drag the header (not the collapse button) with mouse, pen or touch.
// - The window is kept inside the browser viewport.
// - The position is remembered (localStorage, if available).
// - Double-click the header to reset to the default bottom-right position.

(function () {
  const STORAGE_KEY = 'cshm.viewerPos';

  const panel  = document.getElementById('panel-viewer');
  const header = document.getElementById('viewer-header');
  if (!panel || !header) return;

  let drag = null; // { id, offX, offY }

  function isPinned() {
    return panel.classList.contains('moved');
  }

  function clamp(left, top) {
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    const maxLeft = Math.max(0, window.innerWidth - w);
    // Keep the status bar at the bottom visible.
    const statusH = document.getElementById('statusbar')?.offsetHeight ?? 0;
    const maxTop  = Math.max(0, window.innerHeight - statusH - h);

    return {
      left: Math.min(Math.max(0, left), maxLeft),
      top:  Math.min(Math.max(0, top),  maxTop),
    };
  }

  function place(left, top) {
    const p = clamp(left, top);
    panel.style.left = p.left + 'px';
    panel.style.top  = p.top + 'px';
    panel.classList.add('moved');
    return p;
  }

  function save(p) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch (e) { /* storage unavailable (e.g. private mode) */ }
  }

  function reset() {
    panel.classList.remove('moved');
    panel.style.left = '';
    panel.style.top = '';
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) { /* ignore */ }
    notifyResize();
  }

  // Keep a moved window on-screen (after window resize or expand/collapse).
  function clampViewerPosition() {
    if (!isPinned()) return;
    const rect = panel.getBoundingClientRect();
    place(rect.left, rect.top);
  }

  function notifyResize() {
    if (typeof resizeViewer === 'function') {
      setTimeout(() => resizeViewer(), 30);
    }
  }

  header.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (e.target.closest('#viewer-toggle')) return;

    const rect = panel.getBoundingClientRect();

    drag = {
      id: e.pointerId,
      offX: e.clientX - rect.left,
      offY: e.clientY - rect.top,
    };

    // Switch from bottom/right anchoring to explicit left/top.
    place(rect.left, rect.top);

    header.setPointerCapture(e.pointerId);
    panel.classList.add('dragging');
    document.body.classList.add('viewer-dragging');
    e.preventDefault();
  });

  header.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    place(e.clientX - drag.offX, e.clientY - drag.offY);
  });

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;

    panel.classList.remove('dragging');
    document.body.classList.remove('viewer-dragging');

    const rect = panel.getBoundingClientRect();
    save({ left: rect.left, top: rect.top });
  }

  header.addEventListener('pointerup', endDrag);
  header.addEventListener('pointercancel', endDrag);

  header.addEventListener('dblclick', e => {
    if (e.target.closest('#viewer-toggle')) return;
    reset();
  });

  // Expanding a window near the bottom edge would push it off-screen.
  panel.addEventListener('transitionend', e => {
    if (e.target === panel && (e.propertyName === 'height' || e.propertyName === 'width')) {
      clampViewerPosition();
    }
  });

  window.addEventListener('resize', clampViewerPosition);

  // Restore saved position.
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
      place(saved.left, saved.top);
    }
  } catch (e) { /* ignore */ }

  window.clampViewerPosition = clampViewerPosition;
})();
