// The host supplies the selection type and a stable key. No document model is required.
(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounts = new WeakMap();

  api.inspector = function inspector(root) {
    if (mounts.has(root)) return mounts.get(root);
    const views = [...root.querySelectorAll(':scope > [data-ss-view]')];
    const byName = new Map(views.map(view => [view.dataset.ssView, view]));
    if (!views.length || byName.size !== views.length || byName.has('')) {
      throw new TypeError('Give each inspector view a unique name.');
    }
    const stack = api.stack(root);
    const panel = root.closest('.ss-panel');
    const scroll = new Map();
    const hadStack = root.classList.contains('ss-stack');
    root.classList.add('ss-stack');
    let key = null;
    const disclosures = () => [...root.querySelectorAll('details[data-ss-disclosure]')];
    const focusable = 'button:enabled, input:enabled, select:enabled, textarea:enabled, summary, a[href], [tabindex="0"]';

    function show(name, nextKey = null) {
      const next = byName.get(name);
      const previous = stack.current;
      if (!next || (previous === name && key === nextKey)) return false;
      const previousKey = key;
      key = nextKey;
      if (previous !== name) {
        const active = document.activeElement;
        const transfer = byName.get(previous).contains(active);
        if (panel) scroll.set(previous, panel.scrollTop);
        // Keep mounted controls and their drafts. Only transfer focus if it
        // would otherwise end up in the hidden view.
        stack.go(name, {focus: false});
        if (panel) panel.scrollTop = scroll.get(name) || 0;
        if (transfer) {
          const options = [...next.querySelectorAll(focusable)].filter(node =>
            node.getClientRects().length && !node.closest('[inert]'));
          const match = active.dataset.ssField &&
            options.find(node => node.dataset.ssField === active.dataset.ssField);
          if (!options.length && !next.hasAttribute('tabindex')) next.tabIndex = -1;
          (match || options[0] || next).focus({preventScroll: true});
        }
      }
      root.dispatchEvent(new CustomEvent('ss-inspect', {
        detail: {name, key, previous, previousKey}, bubbles: true
      }));
      return true;
    }

    const controller = {
      get current() { return stack.current; },
      get key() { return key; },
      show,
      snapshot() {
        return Object.fromEntries(disclosures().map(d => [d.dataset.ssDisclosure, d.open]));
      },
      restore(values) {
        for (const d of disclosures()) {
          const name = d.dataset.ssDisclosure;
          if (values && Object.hasOwn(values, name) && typeof values[name] === 'boolean') d.open = values[name];
        }
      },
      destroy() {
        stack.destroy();
        if (!hadStack) root.classList.remove('ss-stack');
        mounts.delete(root);
      }
    };
    mounts.set(root, controller);
    return controller;
  };
})();
