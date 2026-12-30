// Stationary application frame. The host supplies commands and document content.
(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const frames = new WeakMap();

  api.frame = function frame(root) {
    if (frames.has(root)) return frames.get(root);
    const tabs = root.querySelector('[data-ss-tools]');
    const choices = [...tabs.querySelectorAll(':scope > button')];
    const parts = choices.map(button => document.getElementById(button.getAttribute('aria-controls')));
    if (!parts.length || parts.some(p => !p || !root.contains(p))) {
      throw new Error('Each ribbon choice needs a tool group inside its frame.');
    }
    const sidebar = [...root.querySelectorAll('.ss-persistent [data-ss-toggle]')];
    const compactButtons = root.querySelectorAll('[data-ss-compact-toggle]');
    const events = new AbortController();
    const on = (el, type, fn) => el.addEventListener(type, fn, {signal: events.signal});
    const emit = (event, detail) => root.dispatchEvent(new CustomEvent(event, {bubbles: true, detail}));
    const body = root.querySelector('.ss-frame-body');
    const narrow = () => getComputedStyle(body).getPropertyValue('--ss-overlay').trim() === '1';
    const selector = api.segmented(tabs);
    let index = choices.findIndex(b => b.getAttribute('aria-pressed') === 'true');
    if (!selector || index < 0) throw new Error('Provide at least one enabled ribbon choice.');
    let overlay;

    // CSS retargets from the actual painted opacity and position on a reversal.
    function show(i, initial = false) {
      if (!initial && index === i) return;
      const direction = i > index ? 1 : -1;
      index = i;
      parts.forEach((part, j) => {
        const active = i === j;
        if (!active && part.hidden) return;
        part.style.setProperty('--ss-offset', (active ? direction : -direction) * 9 + 'px');
        if (active) {
          const fresh = part.hidden;
          part.hidden = false;
          if (!initial && fresh) part.getBoundingClientRect();
          part.inert = false;
          part.setAttribute('data-ss-current', '');
        } else {
          if (part.contains(document.activeElement)) choices[i].focus({preventScroll: true});
          part.inert = true;
          part.removeAttribute('data-ss-current');
          const moves = initial ? [] : part.getAnimations();
          if (!moves.length) part.hidden = true;
          else Promise.allSettled(moves.map(move => move.finished)).then(() => {
            if (part.inert && !part.getAnimations().some(a => a.playState === 'running')) part.hidden = true;
          });
        }
      });
      if (!initial) emit('ss-tools', {index, id: parts[index].id});
    }
    function compact(value, initial = false) {
      const was = root.hasAttribute('data-ss-compact');
      root.toggleAttribute('data-ss-compact', value);
      compactButtons.forEach(button => button.setAttribute('aria-pressed', String(value)));
      if (!initial && value !== was) emit('ss-compact', {compact: value});
    }
    const expanded = button => button.getAttribute('aria-expanded') === 'true';
    function dismiss(except) {
      for (const button of sidebar) if (button !== except && expanded(button)) button.click();
    }
    function resize() {
      const next = narrow();
      if (next === overlay) return;
      overlay = next;
      if (overlay) {
        const previous = document.activeElement;
        dismiss();
        // A responsive layout change is not a request to focus a toggle.
        if (previous === document.body && sidebar.includes(document.activeElement)) {
          document.activeElement.blur();
        } else if (previous && !previous.closest('[inert]') && previous !== document.activeElement) {
          previous.focus({preventScroll: true});
        }
      }
    }
    api.mountPanels(root);
    show(index, true);
    compact(root.hasAttribute('data-ss-compact'), true);
    on(tabs, 'ss-change', e => show(e.detail.index));
    for (const button of compactButtons) {
      on(button, 'click', () => compact(!root.hasAttribute('data-ss-compact')));
    }
    for (const button of sidebar) {
      on(button, 'click', () => {
        if (overlay && expanded(button)) {
          dismiss(button);
          button.focus({preventScroll: true});
        }
      });
    }
    on(root, 'keydown', e => {
      if (e.defaultPrevented || e.isComposing) return;
      if (e.ctrlKey && e.key === 'F1') {
        e.preventDefault();
        if (!e.repeat) compact(!root.hasAttribute('data-ss-compact'));
      } else if (e.key === 'Escape' && overlay && !e.target.closest('dialog, .ss-popover')) {
        const open = sidebar.find(expanded);
        if (open) { e.preventDefault(); open.click(); }
      }
    });
    on(body, 'pointerdown', e => {
      if (overlay && e.target.closest('.ss-stage')) dismiss();
    });
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    resize();
    const controller = {
      get index() { return index; },
      get overlay() { return overlay; },
      get compact() { return root.hasAttribute('data-ss-compact'); },
      set compact(value) { compact(!!value); },
      select(i) { selector.select(i); },
      dismiss,
      destroy() {
        observer.disconnect();
        events.abort();
        frames.delete(root);
      }
    };
    frames.set(root, controller);
    return controller;
  };
})();
