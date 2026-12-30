// Selection is keyed separately from focus. Only a completed move changes order.
(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounted = new WeakMap();
  const keyOf = row => row.dataset.key;
  const item = row => row.querySelector(':scope > [data-ss-item]');

  api.selection = function selection(list) {
    if (mounted.has(list)) return mounted.get(list);
    const listeners = new AbortController();
    const on = (target, type, fn, capture = false) =>
      target.addEventListener(type, fn, {capture, signal: listeners.signal});
    const emit = (name, detail) => list.dispatchEvent(new CustomEvent(name, {bubbles: true, detail}));
    const rows = () => [...list.querySelectorAll(':scope > [data-key]')];
    const enabled = row => !row.hidden && !row.inert && item(row)?.matches(':enabled');
    const choices = () => rows().filter(enabled);
    const selected = () => choices().filter(row => keys.has(keyOf(row)));
    const initial = choices().filter(row => item(row).getAttribute('aria-pressed') === 'true');
    const keys = new Set(initial.map(keyOf));
    let current, anchor, picking, drag, scrollFrame, suppressClick, beforeEmpty;
    const state = () => ({key: current, keys: selected().map(keyOf), picking: !!picking});

    function paint() {
      list.toggleAttribute('data-ss-picking', !!picking);
      for (const row of rows()) {
        const key = keyOf(row), pressed = keys.has(key);
        row.toggleAttribute('data-ss-selected', pressed);
        row.toggleAttribute('data-ss-current', key === current);
        item(row)?.setAttribute('aria-pressed', String(pressed));
      }
    }

    function choose(next, key) {
      const changed = current !== key || next.length !== keys.size || next.some(k => !keys.has(k));
      keys.clear();
      for (const k of next) keys.add(k);
      current = key;
      paint();
      if (changed) emit('ss-selection', state());
    }

    function selectRow(row, event) {
      const key = keyOf(row);
      const all = choices().map(keyOf);
      if (event.shiftKey && all.includes(anchor)) {
        const a = all.indexOf(anchor), b = all.indexOf(key);
        choose(all.slice(Math.min(a,b), Math.max(a,b) + 1), key);
      } else if (picking || event.ctrlKey || event.metaKey) {
        const next = new Set(keys);
        if (!next.delete(key) || !next.size) next.add(key);
        anchor = key;
        choose([...next], next.has(key) ? key : [...next].pop());
      } else {
        anchor = key;
        choose([key], key);
      }
    }

    function setPicking(value, cancel = false) {
      if (!!value === !!picking) return;
      if (value) {
        picking = {...state(), release: api.input?.hold()};
      } else {
        const saved = picking;
        picking = null;
        saved.release?.();
        if (cancel) {
          const next = choices().map(keyOf).filter(k => saved.keys.includes(k));
          if (next.length) {
            keys.clear();
            next.forEach(k => keys.add(k));
            current = anchor = next.includes(saved.key) ? saved.key : next[0];
          }
        }
      }
      paint();
      emit('ss-selection', state());
    }

    // Number slots in the visible order, then put the reordered rows back
    // in the same slots. Hidden and disabled neighbours stay in place.
    function insert(group, slot) {
      const all = rows(), rest = all.filter(row => enabled(row) && !group.includes(row));
      if (!group.length || !group.every(enabled) || slot < 0 || slot > rest.length) return false;
      const visible = [...rest.slice(0, slot), ...group, ...rest.slice(slot)];
      let index = 0;
      const order = all.map(row => enabled(row) ? visible[index++] : row);
      if (order.every((row, i) => row === all[i])) return false;
      api.reflow(list, () => {
        for (let i = order.length - 1; i >= 0; i--) {
          if (order[i] !== all[i]) list.insertBefore(order[i], order[i + 1] || null);
        }
      });
      emit('ss-reorder', {order: order.map(keyOf), keys: selected().map(keyOf)});
      return true;
    }

    function move(step) {
      if (drag || (step !== -1 && step !== 1)) return false;
      const group = selected();
      if (!group.length) return false;
      const all = choices();
      const slot = step < 0 ? all.indexOf(group[0]) - 1 :
        all.indexOf(group[group.length - 1]) - group.length + 2;
      return insert(group, slot);
    }

    function rowAt(target) {
      const row = target.closest('[data-key]');
      if (row?.parentElement === list && enabled(row)) return row;
    }
    on(list, 'click', e => {
      if (suppressClick && e.detail) {
        suppressClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const row = rowAt(e.target);
      if (!row || drag) return;
      if (e.target.closest('[data-ss-item]')) selectRow(row, e);
      else if (e.target.closest('[data-ss-grip]')) controller.select(keyOf(row));
    }, true);

    on(list, 'keydown', e => {
      if (e.defaultPrevented || e.isComposing || drag) return;
      if (e.key === 'Escape' && picking) {
        e.preventDefault();
        setPicking(false, true);
        return;
      }
      const row = rowAt(e.target);
      if (!row || !e.target.closest('[data-ss-item], [data-ss-grip]')) return;
      const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      if (e.altKey && step) {
        e.preventDefault();
        controller.select(keyOf(row));
        if (move(step)) reveal(row);
      } else if (!e.altKey && (step || e.key === 'Home' || e.key === 'End')) {
        e.preventDefault();
        const all = choices();
        const next = e.key === 'Home' ? all[0] : e.key === 'End' ? all.at(-1) : all[all.indexOf(row) + step];
        if (!next) return;
        item(next).focus({preventScroll: true});
        reveal(next);
        if (e.shiftKey || (!picking && !e.ctrlKey && !e.metaKey)) selectRow(next, e);
      }
    });

    function reveal(row) {
      // Read layout offsets, independent of any running collection animation.
      if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
      else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    }

    function preview() {
      const {x, y, group} = drag;
      const box = list.getBoundingClientRect();
      const valid = x >= box.left - 20 && x <= box.right + 20 && y >= box.top - 28 && y <= box.bottom + 28;
      list.toggleAttribute('data-ss-preview', valid);
      if (!valid) { drag.slot = -1; return; }
      const rest = choices().filter(row => !group.includes(row));
      const position = y - box.top - list.clientTop + list.scrollTop;
      const next = rest.find(row => row.offsetTop + row.offsetHeight / 2 > position);
      drag.slot = next ? rest.indexOf(next) : rest.length;
      const end = rest.at(-1);
      const mark = next ? next.offsetTop : end ? end.offsetTop + end.offsetHeight - 2 : 0;
      list.style.setProperty('--ss-insert-at', mark + 'px');
      if (scrollFrame || list.scrollHeight <= list.clientHeight) return;
      const edge = Math.min(34, box.height / 4);
      const distance = y < box.top + edge ? y - box.top - edge : Math.max(0, y - box.bottom + edge);
      if (distance) scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const before = list.scrollTop;
        list.scrollTop += Math.sign(distance) * Math.ceil(Math.min(12, Math.abs(distance) / 3));
        if (before !== list.scrollTop) preview();
      });
    }

    function finish(commit = false) {
      if (!drag) return;
      const {handle, id, group, moving, slot, row, scroll} = drag;
      drag = null;
      cancelAnimationFrame(scrollFrame);
      scrollFrame = 0;
      if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
      if (!moving) {
        suppressClick = !commit;
        return;
      }
      suppressClick = true;
      for (const node of group) node.removeAttribute('data-ss-moving');
      list.removeAttribute('data-ss-preview');
      list.style.removeProperty('--ss-insert-at');
      if (!commit || slot < 0 || group.some(node => node.parentElement !== list)) {
        list.scrollTop = scroll;
        return;
      }
      if (!keys.has(keyOf(row))) controller.select(keyOf(row));
      insert(group, slot);
    }

    on(list, 'pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || drag) return;
      suppressClick = false;
      const handle = e.target.closest('[data-ss-grip]');
      const row = rowAt(e.target);
      if (!handle || !row || handle.disabled) return;
      const group = keys.has(keyOf(row)) ? selected() : [row];
      handle.setPointerCapture(e.pointerId);
      drag = {handle, id: e.pointerId, group, row, start: e.clientY, scroll: list.scrollTop};
    });
    on(list, 'dragstart', e => { if (drag) e.preventDefault(); });
    on(list, 'pointermove', e => {
      if (drag?.id !== e.pointerId) return;
      if (!drag.moving) {
        if (Math.abs(e.clientY - drag.start) < 5) return;
        drag.moving = true;
        for (const node of drag.group) node.setAttribute('data-ss-moving', '');
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
      preview();
    });
    on(list, 'pointerup', e => {
      if (drag?.id !== e.pointerId) return;
      if (drag.moving) {
        drag.x = e.clientX;
        drag.y = e.clientY;
        preview();
      }
      finish(true);
    });
    for (const event of ['pointercancel', 'lostpointercapture']) {
      on(list, event, e => { if (drag?.id === e.pointerId) finish(); });
    }
    on(window, 'keydown', e => {
      if (drag && e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        finish();
      }
    }, true);
    on(window, 'blur', () => finish());

    const controller = {
      get keys() { return state().keys; },
      get key() { return current; },
      get picking() { return !!picking; },
      set picking(value) { setPicking(value); },
      select(key) {
        const row = choices().find(r => keyOf(r) === String(key));
        if (row && !keys.has(keyOf(row))) {
          anchor = keyOf(row);
          choose([anchor], anchor);
        }
      },
      move,
      refresh() {
        finish();
        const available = choices().map(keyOf);
        if (!available.length) {
          beforeEmpty ||= {keys: new Set(keys), current};
          choose([], undefined);
          return;
        }
        const prior = beforeEmpty || {keys, current};
        beforeEmpty = null;
        const next = available.filter(k => prior.keys.has(k));
        if (!next.length) next.push(available[0]);
        const key = next.includes(prior.current) ? prior.current : next[0];
        if (!next.includes(anchor)) anchor = key;
        choose(next, key);
      },
      destroy() {
        listeners.abort();
        finish();
        picking?.release?.();
        list.removeAttribute('data-ss-selection');
        list.removeAttribute('data-ss-picking');
        for (const row of rows()) {
          row.removeAttribute('data-ss-selected');
          row.removeAttribute('data-ss-current');
        }
        mounted.delete(list);
      }
    };
    list.setAttribute('data-ss-selection', '');
    mounted.set(list, controller);
    const first = initial[0] || choices()[0];
    if (first) {
      current = anchor = keyOf(first);
      keys.add(current);
    }
    paint();
    return controller;
  };
})();
