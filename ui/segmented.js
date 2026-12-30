(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounted = new WeakMap();
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => preference.matches || document.documentElement.dataset.motion === 'reduced';
  const blend = (a, b, ratio) => a + (b - a) * ratio;

  // Stop the damped response at its first rest, with no trailing oscillation.
  const phase = Math.atan(Math.PI / 4.4);
  function spring(t) {
    const wave = Math.sin(phase + Math.PI * t) / Math.sin(phase);
    return (1 - wave * Math.exp(-4.4 * t)) / (1 + Math.exp(-4.4));
  }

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
    const on = (target, type, fn, capture = false) => target.addEventListener(type, fn, {capture, signal: listeners.signal});
    const emit = (name, detail) => root.dispatchEvent(new CustomEvent(name, {bubbles: true, detail}));
    const reverse = () => getComputedStyle(root).direction === 'rtl';
    let position = index, frame = 0, drag = null, suppressClick = false;
    let stops = [], scale = 1, velocity = 0, width = 0;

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

    // Measure in logical CSS pixels. This also handles a scaled container.
    function measure() {
      const box = root.getBoundingClientRect();
      if (!box.width) return;
      const css = getComputedStyle(root);
      const rtl = css.direction === 'rtl';
      const border = parseFloat(css.borderInlineStartWidth);
      const zoom = box.width / parseFloat(css.width);
      const next = buttons.map(button => {
        const rect = button.getBoundingClientRect();
        const start = rtl ? box.right - rect.right : rect.left - box.left;
        return {center: (start + rect.width / 2) / zoom - border, width: rect.width / zoom};
      });
      if (scale === zoom && next.every((p, i) =>
        p.center === stops[i]?.center && p.width === stops[i].width)) return;
      const ratio = frame ? width / between(position, 'width') : 1;
      scale = zoom;
      stops = next;
      root.setAttribute('data-ss-ready', '');
      // Rebase an active gesture at its last pointer location during a resize.
      if (drag?.moving) {
        drag.start = between(position, 'center');
        drag.x = drag.last;
      }
      paint(position, ratio * between(position, 'width'), false);
    }

    function between(value, key) {
      const i = Math.floor(value);
      return blend(stops[i][key], stops[Math.ceil(value)][key], value - i);
    }

    // Resolve the fractional slot from the two neighbouring centres. A wide
    // label should take more pointer travel than a narrow one.
    function slot(center) {
      if (center <= stops[0].center) return 0;
      const next = stops.findIndex(p => p.center >= center);
      if (next < 0) return stops.length - 1;
      const left = stops[next - 1].center;
      return next - 1 + (center - left) / (stops[next].center - left);
    }

    function paint(value, size, announce = true) {
      position = value;
      width = size;
      root.style.setProperty('--ss-position', value);
      if (stops.length) {
        const center = between(value, 'center');
        root.style.setProperty('--ss-thumb-start', (center - size / 2) + 'px');
        root.style.setProperty('--ss-thumb-width', size + 'px');
      }
      buttons.forEach((button, i) => {
        const ink = Math.min(1, Math.max(0, 1.5 - 2 * Math.abs(i - value)));
        button.style.setProperty('--ss-label-mix', ink * 100 + '%');
      });
      if (announce) emit('ss-preview', {position});
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = velocity = 0;
      root.removeAttribute('data-ss-sliding');
    }

    function finish() {
      stop();
      paint(index, stops[index]?.width ?? 0);
    }

    function settle() {
      const target = stops[index];
      if (!target || reduced()) return finish();
      const start = position;
      const distance = Math.abs(target.center - between(start, 'center'));
      if (distance < .01 && Math.abs(width - target.width) < .01) return finish();

      const duration = Math.min(325, 209 + 6 * Math.sqrt(distance));
      const peak = Math.min(16, .105 * distance);
      const ratio = width / between(start, 'width');
      const speed = velocity;
      const began = performance.now();
      let previous = began;
      cancelAnimationFrame(frame);
      root.setAttribute('data-ss-sliding', '');
      function tick(now) {
        const elapsed = Math.max(0, now - began);
        const t = elapsed / duration;
        if (t >= 1 || reduced()) return finish();
        const p = spring(t);
        // Keep the original clock while a container or its labels resize.
        const origin = between(start, 'center');
        const initialWidth = between(start, 'width') * ratio;
        // Briefly retain momentum on interruption, then brake into the new path.
        const carry = speed * elapsed * Math.exp(-t * 12) * (1 - t) ** 2;
        const value = slot(blend(origin, stops[index].center, p) + carry);
        const stretch = peak * (1 - (2 * p - 1) ** 2);
        if (now > previous) {
          velocity = (between(value, 'center') - between(position, 'center')) / (now - previous);
          previous = now;
        }
        frame = requestAnimationFrame(tick);
        paint(value, blend(initialWidth, stops[index].width, p) + stretch);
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
      measure();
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
        e.stopPropagation();
        return;
      }
      const button = e.target.closest('button');
      const i = buttons.indexOf(button);
      if (!available(i)) return;
      button.focus({preventScroll: true});
      select(i);
    }, true);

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
      if (drag || !e.isPrimary || e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      suppressClick = false;
      const button = buttons[index];
      if (!button.contains(e.target) || button.disabled) return;
      measure();
      if (!stops.length) return;
      drag = {id: e.pointerId, x: e.clientX, y: e.clientY, sign: reverse() ? -1 : 1, button};
      button.setPointerCapture(e.pointerId);
    });

    function move(e) {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (!drag.moving) {
        if (Math.abs(dx) < (e.pointerType === 'touch' ? 9 : 4) || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
        drag.moving = true;
        drag.start = between(position, 'center');
        root.setAttribute('data-ss-dragging', '');
        stop();
      }
      drag.last = e.clientX;
      const value = slot(drag.start + dx * drag.sign / scale);
      paint(value, between(value, 'width'));
    }
    on(root, 'pointermove', move);

    on(root, 'pointerup', e => {
      if (drag?.id !== e.pointerId) return;
      const {moving} = drag;
      if (moving && e.clientX !== drag.last) move(e);
      release();
      if (!moving) return;
      const r = root.getBoundingClientRect();
      const inside = e.clientX >= r.left - 22 && e.clientX <= r.right + 22 &&
        e.clientY >= r.top - 22 && e.clientY <= r.bottom + 22;
      const next = Math.round(position);
      if (inside && available(next) && next !== index) buttons[next].click();
      else settle();
    });
    for (const name of ['pointercancel', 'lostpointercapture']) {
      on(root, name, e => { if (drag?.id === e.pointerId) cancel(); });
    }
    on(window, 'keydown', e => {
      // The gesture owns this Escape. A later one can dismiss the host.
      if (e.key === 'Escape' && drag && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        drag.button.focus({preventScroll: true});
        cancel();
      }
    }, true);
    on(window, 'blur', cancel);

    const sizes = new ResizeObserver(measure);
    const controller = {
      select,
      destroy() {
        listeners.abort();
        release();
        stop();
        sizes.disconnect();
        mounted.delete(root);
        root.removeAttribute('data-ss-ready');
        root.style.removeProperty('--ss-thumb-start');
        root.style.removeProperty('--ss-thumb-width');
        root.style.removeProperty('--ss-position');
        for (const button of buttons) {
          button.style.removeProperty('--ss-label-mix');
          if (tabs) button.removeAttribute('tabindex');
        }
      }
    };
    mounted.set(root, controller);
    sync();
    measure();
    sizes.observe(root);
    buttons.forEach(button => sizes.observe(button));
    finish();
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
