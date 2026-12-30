(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounts = new WeakMap();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => preference.matches || document.documentElement.dataset.motion === 'reduced';
  const notify = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, {bubbles: true, detail}));
  const focus = el => el?.focus({preventScroll: true});
  const focusable = '[autofocus],button:enabled,input:enabled,a[href],select:enabled,textarea:enabled,[tabindex="0"]';

  // Listen only for the lifetime of the movement. A superseded transition
  // cannot close a reopened dialog or hide a newly selected view.
  function untilSettled(tracks, finish) {
    if (!tracks.length) {
      finish();
      return;
    }
    const observer = new MutationObserver(() => { if (reduced()) done(); });
    function clear() {
      observer.disconnect();
      preference.removeEventListener('change', done);
    }
    function done() {
      clear();
      finish();
    }
    preference.addEventListener('change', done);
    observer.observe(document.documentElement, {attributes: true, attributeFilter: ['data-motion']});
    Promise.all(tracks.map(a => a.finished)).then(done, clear);
  }

  api.modal = function modal(dialog) {
    if (mounts.has(dialog)) return mounts.get(dialog);
    const listeners = new AbortController();
    const options = {signal: listeners.signal};
    let trigger, origin, pressedOutside, tracks = [], wanted = false, revision = 0;

    function clear() {
      for (const track of tracks) track.cancel();
      tracks = [];
    }
    function restore() {
      revision++;
      clear();
      wanted = false;
      dialog.removeAttribute('data-ss-present');
      dialog.removeAttribute('data-ss-gutter');
      dialog.inert = false;
      origin?.removeAttribute('data-ss-origin');
      if (dialog.open) dialog.close();
      focus(trigger);
      trigger = origin = null;
    }
    function move(open) {
      const turn = ++revision;
      wanted = open;
      dialog.toggleAttribute('data-ss-present', open);
      dialog.inert = !open;
      if (reduced() || !dialog.animate) {
        clear();
      } else if (tracks.length) {
        for (const track of tracks) track.reverse();
      } else {
        const to = dialog.querySelector('[data-ss-destination]');
        const target = to?.getBoundingClientRect();
        const from = origin?.getBoundingClientRect();
        if (from?.width && from.height && target?.width && target.height &&
            from.top < innerHeight && from.bottom > 0 && from.left < innerWidth && from.right > 0) {
          // Map the destination inside the real dialog onto the source. This
          // keeps the artwork in one place in the DOM, with no cloned IDs.
          origin.setAttribute('data-ss-origin', '');
          const box = dialog.getBoundingClientRect();
          const sx = from.width / target.width, sy = from.height / target.height;
          const x = from.left - box.left - sx * (target.left - box.left);
          const y = from.top - box.top - sy * (target.top - box.top);
          const transform = 'translate(' + x + 'px,' + y + 'px) scale(' + sx + ',' + sy + ')';
          const bare = {backgroundColor: 'transparent', borderColor: 'transparent', boxShadow: 'none'};
          const timing = {duration: 380, easing: 'cubic-bezier(.36,0,.18,1)', direction: open ? 'normal' : 'reverse', fill: 'both'};
          tracks.push(dialog.animate([{...bare, transform}, {...bare, offset: .35}, {transform: 'none'}], timing));
          for (const child of dialog.children) {
            if (!child.contains(to)) tracks.push(child.animate([{opacity: 0}, {opacity: 0, offset: .48}, {}], timing));
          }
        } else {
          tracks.push(dialog.animate([{opacity: 0, translate: '0 8px'}, {opacity: 1, translate: '0 0'}], {
            duration: 210, easing: 'ease-out', direction: open ? 'normal' : 'reverse', fill: 'both'
          }));
        }
      }
      untilSettled(tracks, () => {
        if (turn !== revision) return;
        if (open) clear();
        else restore();
      });
      notify(dialog, 'ss-modal-change', {open});
    }
    function open(button = document.activeElement, source) {
      if (wanted) return;
      if (!dialog.open) {
        trigger = button;
        origin = source;
        pressedOutside = false;
        const root = document.documentElement;
        dialog.toggleAttribute('data-ss-gutter', innerWidth > root.clientWidth &&
          getComputedStyle(root).scrollbarGutter === 'auto');
        dialog.showModal();
      }
      move(true);
      if (!dialog.contains(document.activeElement)) focus(dialog.querySelector(focusable) || dialog);
    }
    function close() { if (wanted) move(false); }
    function outside(e) {
      const box = dialog.getBoundingClientRect();
      return e.target === dialog && (e.clientX < box.left || e.clientX > box.right ||
        e.clientY < box.top || e.clientY > box.bottom);
    }
    dialog.addEventListener('pointerdown', e => { pressedOutside = outside(e); }, options);
    dialog.addEventListener('click', e => {
      const action = e.target.closest('[data-ss-close]');
      if ((pressedOutside && outside(e)) ||
          action?.closest('dialog, .ss-panel, .ss-popover') === dialog) close();
      pressedOutside = false;
    }, options);
    dialog.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.target.closest('.ss-popover[data-ss-open]')) return;
      e.preventDefault();
      close();
    }, options);
    dialog.addEventListener('cancel', e => {
      if (!e.defaultPrevented) { e.preventDefault(); close(); }
    }, options);
    dialog.addEventListener('close', () => {
      if (!dialog.open && wanted) {
        restore();
        notify(dialog, 'ss-modal-change', {open: false});
      }
    }, options);
    const controller = {
      open, close,
      get opened() { return wanted; },
      destroy() {
        listeners.abort();
        if (dialog.open || trigger) restore();
        mounts.delete(dialog);
      }
    };
    mounts.set(dialog, controller);
    return controller;
  };

  api.stack = function stack(root) {
    if (mounts.has(root)) return mounts.get(root);
    const views = [...root.querySelectorAll(':scope > [data-ss-view]')];
    const home = views.find(view => !view.hidden) || views[0];
    if (!home) return null;
    const history = [];
    const listeners = new AbortController();
    const options = {signal: listeners.signal};
    let current = home, tracks = [], revision = 0;

    function settle() {
      for (const track of tracks) track.cancel();
      tracks = [];
      for (const view of views) {
        view.hidden = view !== current;
        view.inert = false;
        view.removeAttribute('data-ss-leaving');
      }
    }
    function pose(view) {
      const css = getComputedStyle(view);
      return {opacity: css.opacity, transform: css.transform};
    }
    function switchTo(next, back, target, animate) {
      const turn = ++revision;
      const previous = current;
      const direction = (back ? -1 : 1) * (getComputedStyle(root).direction === 'rtl' ? -1 : 1);
      const oldHeight = root.getBoundingClientRect().height;
      const outgoing = pose(previous);
      const incoming = next.hidden ? {opacity: 0, transform: 'translateX(' + direction * 24 + 'px)'} : pose(next);
      current = next;
      settle();
      if (animate && oldHeight && root.animate && !reduced()) {
        const height = root.getBoundingClientRect().height;
        const timing = {duration: 260, easing: 'cubic-bezier(.32,0,.2,1)', fill: 'both'};
        previous.inert = true;
        previous.setAttribute('data-ss-leaving', '');
        previous.hidden = false;
        tracks.push(previous.animate([outgoing, {opacity: 0, transform: 'translateX(' + direction * -18 + 'px)'}],
          {...timing, duration: 155}));
        tracks.push(next.animate([incoming, {opacity: 1, transform: 'none'}], timing));
        if (height !== oldHeight && !root.matches('.ss-panel[data-ss-adaptive] > :only-child')) tracks.push(root.animate([{height: oldHeight + 'px'}, {height: height + 'px'}], timing));
        untilSettled(tracks, () => { if (turn === revision) settle(); });
      }
      if (target !== false) {
        const control = target?.isConnected && next.contains(target) ? target : next.querySelector(focusable);
        if (!control && !next.hasAttribute('tabindex')) next.tabIndex = -1;
        focus(control || next);
      }
      notify(root, 'ss-view', {name: next.dataset.ssView, previous: previous.dataset.ssView});
      return true;
    }
    function go(name, {focus = true, history: push = focus, trigger = document.activeElement} = {}) {
      const next = views.find(view => view.dataset.ssView === name);
      if (!next || next === current) return false;
      const back = !push && views.indexOf(next) < views.indexOf(current);
      if (push) history.push({view: current, trigger});
      else history.length = 0;
      return switchTo(next, back, focus ? null : false, true);
    }
    function back() {
      const entry = history.pop();
      return entry ? switchTo(entry.view, true, entry.trigger, true) : false;
    }
    function reset() {
      history.length = 0;
      if (current !== home) switchTo(home, true, false, false);
      else { revision++; settle(); }
    }
    root.addEventListener('click', e => {
      const trigger = e.target.closest('[data-ss-next],[data-ss-back]');
      if (trigger?.closest('.ss-stack') !== root) return;
      if (trigger.hasAttribute('data-ss-back')) back();
      else go(trigger.dataset.ssNext, {trigger});
    }, options);
    root.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.isComposing || e.key !== 'Escape') return;
      const popover = e.target.closest('.ss-popover[data-ss-open]');
      if (popover && root.contains(popover)) return;
      if (back()) e.preventDefault();
    }, options);
    settle();
    const controller = {
      go, back, reset,
      get current() { return current.dataset.ssView; },
      destroy() {
        listeners.abort();
        reset();
        mounts.delete(root);
      }
    };
    mounts.set(root, controller);
    return controller;
  };
})();
