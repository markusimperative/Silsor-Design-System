(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounted = new WeakMap();
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => preference.matches || document.documentElement.dataset.motion === 'reduced';

  function segmented(root) {
    if (mounted.has(root)) return mounted.get(root);
    const buttons = Array.from(root.querySelectorAll(':scope > button'));
    const tabs = root.getAttribute('role') === 'tablist';
    const state = tabs ? 'aria-selected' : 'aria-pressed';
    const available = i => buttons[i] && !buttons[i].disabled;
    let index = buttons.findIndex((b, i) => available(i) && b.getAttribute(state) === 'true');
    if (index < 0) index = buttons.findIndex((_, i) => available(i));
    if (index < 0) return null;

    const listeners = new AbortController();
    const on = (target, type, fn) => target.addEventListener(type, fn, {signal: listeners.signal});
    const emit = (name, detail) => root.dispatchEvent(new CustomEvent(name, {bubbles: true, detail}));
    const reverse = () => getComputedStyle(root).direction === 'rtl';
    let position = index, frame = 0, drag = null, suppressClick = false;

    function sync() {
      buttons.forEach((button, i) => {
        button.setAttribute(state, String(i === index));
        if (tabs) {
          button.tabIndex = i === index ? 0 : -1;
          const panel = document.getElementById(button.getAttribute('aria-controls'));
          if (panel) panel.hidden = i !== index;
        }
      });
    }

    function paint(value) {
      position = value;
      root.style.setProperty('--ss-position', value);
      buttons.forEach((button, i) => {
        const ink = Math.min(1, Math.max(0, 1.5 - 2 * Math.abs(i - value)));
        button.style.setProperty('--ss-ink', ink * 100 + '%');
      });
      emit('ss-preview', {position});
    }

    // Start from the last painted position, including on a quick reversal.
    function settle() {
      cancelAnimationFrame(frame);
      const start = position;
      const distance = Math.abs(index - start);
      if (distance < .001 || reduced()) {
        paint(index);
        return;
      }
      const duration = Math.min(320, 195 + 65 * Math.sqrt(distance));
      const began = performance.now();
      function tick(now) {
        const t = Math.max(0, Math.min(1, (now - began) / duration));
        if (t >= 1 || reduced()) return paint(index);
        const progress = t * t * (3 - 2 * t);
        frame = requestAnimationFrame(tick);
        paint(start + (index - start) * progress);
      }
      frame = requestAnimationFrame(tick);
    }

    function release() {
      if (!drag) return;
      const {id, button, moving} = drag;
      drag = null;
      root.removeAttribute('data-ss-dragging');
      if (moving) suppressClick = true;
      if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    }

    function select(i) {
      if (!Number.isInteger(i) || !available(i)) return;
      release();
      const changed = index !== i;
      index = i;
      sync();
      settle();
      if (changed) emit('ss-change', {index});
    }

    function cancel() {
      if (!drag) return;
      release();
      settle();
    }

    on(root, 'click', e => {
      if (suppressClick && e.detail > 0) {
        suppressClick = false;
        e.preventDefault();
        return;
      }
      const button = e.target.closest('button');
      const i = buttons.indexOf(button);
      if (!available(i)) return;
      button.focus({preventScroll: true});
      select(i);
    });

    on(root, 'keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const i = buttons.indexOf(e.target);
      if (i < 0) return;
      let step, next;
      switch (e.key) {
        case 'ArrowLeft': step = reverse() ? 1 : -1; next = i + step; break;
        case 'ArrowRight': step = reverse() ? -1 : 1; next = i + step; break;
        case 'Home': step = 1; next = 0; break;
        case 'End': step = -1; next = buttons.length - 1; break;
        default: return;
      }
      e.preventDefault();
      while (buttons[next] && !available(next)) next += step;
      if (available(next)) buttons[next].click();
    });

    on(root, 'pointerdown', e => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      suppressClick = false;
      const button = buttons[index];
      if (!button.contains(e.target) || button.disabled) return;
      const width = (root.getBoundingClientRect().width - 6) / buttons.length;
      drag = {id: e.pointerId, x: e.clientX, y: e.clientY, step: reverse() ? -width : width, button};
      button.setPointerCapture(e.pointerId);
    });

    on(root, 'pointermove', e => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (!drag.moving) {
        if (Math.abs(dx) < (e.pointerType === 'touch' ? 9 : 4) || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
        drag.moving = true;
        drag.start = position;
        root.setAttribute('data-ss-dragging', '');
        cancelAnimationFrame(frame);
      }
      paint(Math.max(0, Math.min(buttons.length - 1, drag.start + dx / drag.step)));
    });

    on(root, 'pointerup', e => {
      if (drag?.id !== e.pointerId) return;
      const {moving} = drag;
      release();
      if (!moving) return;
      const r = root.getBoundingClientRect();
      const inside = e.clientX >= r.left - 20 && e.clientX <= r.right + 20 &&
        e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20;
      const next = Math.round(position);
      if (inside && available(next) && next !== index) buttons[next].click();
      else settle();
    });
    for (const name of ['pointercancel', 'lostpointercapture']) {
      on(root, name, e => { if (drag?.id === e.pointerId) cancel(); });
    }
    on(window, 'keydown', e => {
      if (e.key === 'Escape' && drag) {
        e.preventDefault();
        cancel();
      }
    });
    on(window, 'blur', cancel);

    const controller = {
      select,
      destroy() {
        listeners.abort();
        release();
        cancelAnimationFrame(frame);
        mounted.delete(root);
        root.removeAttribute('data-ss-ready');
        root.style.removeProperty('--ss-count');
        root.style.removeProperty('--ss-position');
        for (const button of buttons) {
          button.style.removeProperty('--ss-ink');
          if (tabs) button.removeAttribute('tabindex');
        }
      }
    };
    mounted.set(root, controller);
    root.setAttribute('data-ss-ready', '');
    root.style.setProperty('--ss-count', buttons.length);
    sync();
    paint(index);
    return controller;
  }

  api.segmented = segmented;
  api.mountSegments = (scope = document) => {
    if (scope.matches?.('.ss-segmented')) segmented(scope);
    scope.querySelectorAll('.ss-segmented').forEach(segmented);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => api.mountSegments(), {once: true});
  } else api.mountSegments();
})();
