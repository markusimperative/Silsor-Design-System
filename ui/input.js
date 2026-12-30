// Optional document-wide input preference. Hosts own persistence.
(() => {
  'use strict';
  const api = window.Silsor ||= {};
  if (api.input) return;

  const root = document.documentElement;
  const modes = ['auto', 'desktop', 'touch'];
  let mode = modes.includes(root.dataset.ssMode) ? root.dataset.ssMode : 'auto';
  let focus = root.dataset.ssFocus === 'subtle' ? 'subtle' : 'ring';
  let method = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
  let previous, movement, frame;
  const active = new Set();
  const holds = new Set();
  const nativeDrag = Symbol();

  function publish() {
    frame = 0;
    if (active.size || holds.size) return;
    const layout = mode === 'auto' ? (method === 'touch' ? 'touch' : 'desktop') : mode;
    if (previous && previous.method === method && previous.mode === mode &&
        previous.layout === layout && previous.focus === focus) return;
    previous = Object.freeze({mode, method, layout, focus});
    root.dataset.ssMode = mode;
    root.dataset.ssFocus = focus;
    root.dataset.ssLayout = layout;
    document.dispatchEvent(new CustomEvent('ss-input-change', {detail: previous}));
  }

  // Set focus cues before the browser delivers focus. Commit layout only after
  // a complete gesture, so a pointer never releases over a different control.
  function schedule() {
    if (!frame) frame = requestAnimationFrame(publish);
  }
  function note(next) {
    movement = undefined;
    if (root.dataset.ssInput === next && method === next) return;
    method = next;
    root.dataset.ssInput = next;
    schedule();
  }
  function release(id) {
    if (active.delete(id)) schedule();
  }
  function listen(name, fn) {
    window.addEventListener(name, fn, {capture: true, passive: true});
  }
  listen('pointerdown', e => {
    active.add(e.pointerId);
    if (e.isPrimary) note(e.pointerType || 'mouse');
  });
  listen('pointerup', e => release(e.pointerId));
  listen('pointercancel', e => release(e.pointerId));
  listen('dragstart', e => {
    active.add(nativeDrag);
    queueMicrotask(() => { if (e.defaultPrevented) release(nativeDrag); });
  });
  listen('dragend', () => release(nativeDrag));
  listen('drop', () => release(nativeDrag));
  listen('blur', e => {
    if (e.target !== window) return;
    active.clear();
    movement = undefined;
    schedule();
  });
  listen('pointermove', e => {
    if (active.size || e.buttons || e.pointerType !== 'mouse') return;
    if (method === 'mouse') return;
    if (method === 'keyboard') {
      if (e.movementX || e.movementY) note('mouse');
      return;
    }
    // A hybrid can report trackpad jitter just after a tap.
    if (!movement || e.timeStamp - movement.time > 350) {
      movement = {x: e.clientX, y: e.clientY, time: e.timeStamp};
    } else if (Math.hypot(e.clientX - movement.x, e.clientY - movement.y) >= 24) {
      note('mouse');
    }
  });
  listen('wheel', e => {
    if (!active.size && !e.ctrlKey && (e.deltaX || e.deltaY)) note('mouse');
  });
  listen('keydown', e => {
    if (e.isComposing || e.keyCode === 229 || active.size ||
        ['Shift', 'Alt', 'Control', 'Meta', 'AltGraph', 'Unidentified'].includes(e.key)) return;
    note('keyboard');
  });

  api.input = {
    get state() { return previous; },
    configure(options = {}) {
      const nextMode = options.mode ?? mode;
      const nextFocus = options.focus ?? focus;
      if (!modes.includes(nextMode) || !['ring', 'subtle'].includes(nextFocus)) {
        throw new TypeError('Expected auto, desktop or touch mode and ring or subtle focus.');
      }
      mode = nextMode;
      focus = nextFocus;
      if (frame) cancelAnimationFrame(frame);
      publish();
    },
    hold() {
      const token = Symbol();
      holds.add(token);
      return () => { if (holds.delete(token)) schedule(); };
    }
  };
  publish();
})();
