// The host owns the task. This status only reflects its current phase.
(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounts = new WeakMap();
  const labels = {idle: 'Idle', processing: 'Processing', loading: 'Loading', complete: 'Complete', error: 'Error'};
  const paths = {
    idle: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18Zm0 5v4l3 2',
    complete: 'M4 12l5 5L20 6',
    error: 'M12 5v8m0 5v.1'
  };

  api.activity = function activity(root) {
    if (mounts.has(root)) return mounts.get(root);
    const original = [...root.childNodes];
    const attributes = ['role', 'aria-atomic', 'data-ss-state'].map(name => [name, root.getAttribute(name)]);
    root.setAttribute('role', 'status');
    root.setAttribute('aria-atomic', 'true');
    const mark = document.createElement('span');
    mark.className = 'ss-activity-mark';
    mark.setAttribute('aria-hidden', 'true');
    for (const phase of Object.keys(labels)) {
      const part = document.createElement('span');
      part.className = 'ss-activity-' + phase;
      if (paths[phase]) {
        part.innerHTML = '<svg class="ss-icon" viewBox="0 0 24 24"><path d="' + paths[phase] + '"/></svg>';
      } else {
        for (let i = 0; i < 3; i++) part.append(document.createElement('i'));
      }
      mark.append(part);
    }
    const label = document.createElement('span');
    label.className = 'ss-activity-label';
    root.replaceChildren(mark, label);
    let state;

    function set(next, text = labels[next]) {
      if (!Object.hasOwn(labels, next) || typeof text !== 'string' || !text.trim()) return false;
      if (state === next && label.textContent === text) return false;
      state = next;
      root.dataset.ssState = state;
      label.textContent = text;
      return true;
    }
    set(attributes[2][1] || 'idle', original.map(node => node.textContent).join('').trim() || undefined);
    if (!state) set('idle');

    const controller = {
      get state() { return state; },
      set,
      destroy() {
        mounts.delete(root);
        for (const [name, value] of attributes) {
          if (value === null) root.removeAttribute(name);
          else root.setAttribute(name, value);
        }
        root.replaceChildren(...original);
      }
    };
    mounts.set(root, controller);
    return controller;
  };
})();
