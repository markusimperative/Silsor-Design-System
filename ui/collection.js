// Animate an ordinary synchronous DOM update. The caller owns the data and order.
(() => {
  const ui = window.Silsor ||= {};
  const active = new WeakMap();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const separate = 420, travel = 390, settle = 245;
  const glide = 'cubic-bezier(.42,0,.24,1)';

  function measure(container, withOpacity) {
    const items = new Map();
    const box = container.getBoundingClientRect();
    const left = box.left + container.clientLeft - container.scrollLeft;
    const top = box.top + container.clientTop - container.scrollTop;
    function bounds(el) {
      const {x, y, width, height} = el.getBoundingClientRect();
      return {el, x: x - left, y: y - top, width, height};
    }
    for (const el of container.children) {
      if (!el.hasAttribute('data-key') || el.hidden) continue;
      const item = bounds(el);
      if (!item.width || !item.height) continue;
      if (withOpacity) item.opacity = getComputedStyle(el).opacity;
      const cover = el.querySelector(':scope > [data-ss-cover]');
      if (cover) {
        const face = bounds(cover);
        if (face.width && face.height) item.cover = face;
      }
      items.set(el.dataset.key, item);
    }
    return items;
  }

  function restoreFocus(focus, index, before, after) {
    // Filtering can leave the hidden control active until the next paint.
    // Preserve deliberate focus changes made by the host inside mutate().
    if (document.activeElement !== document.body && document.activeElement !== focus) return;
    if (index < 0) return;
    const keys = [...before.keys()];
    function tryFocus(node) {
      if (node.closest('[hidden], [inert], [aria-disabled="true"]') ||
          node.matches(':disabled') || !node.getClientRects().length ||
          getComputedStyle(node).visibility !== 'visible') return false;
      node.focus({preventScroll: true});
      return document.activeElement === node;
    }
    function visit(item) {
      if (!item) return false;
      const controls = item.el.querySelectorAll(
        'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable]'
      );
      return [item.el, ...controls].some(el => el.tabIndex >= 0 && tryFocus(el));
    }
    const current = after.get(keys[index]);
    if (current?.el.contains(focus) && tryFocus(focus)) return;
    if (visit(current)) return;
    // Use the previous reading order. Prefer the next neighbour on a tie.
    for (let distance = 1; distance < keys.length; distance++) {
      if (visit(after.get(keys[index + distance])) || visit(after.get(keys[index - distance]))) return;
    }
    for (const [key, item] of after) if (!before.has(key) && visit(item)) return;
  }

  function place(node, box) {
    Object.assign(node.style, {
      left: box.x + 'px', top: box.y + 'px',
      width: box.width + 'px', height: box.height + 'px'
    });
  }

  function departure(item) {
    const clone = item.el.cloneNode(true);
    clone.classList.add('ss-departure');
    clone.removeAttribute('data-key');
    clone.hidden = false;
    for (const el of [clone, ...clone.querySelectorAll('[id], [name]')]) {
      el.removeAttribute('id');
      el.removeAttribute('name');
    }
    place(clone, item);
    return clone;
  }

  // A single, shallow pinch in the surface marks the point of separation.
  function pinch(center, radius, height, depth) {
    const x = center + 'px', left = center - radius + 'px', right = center + radius + 'px';
    return `polygon(0 0, ${left} 0, ${x} ${depth}px, ${right} 0, 100% 0, 100% 100%,
      ${right} 100%, ${x} ${height - depth}px, ${left} 100%, 0 100%)`;
  }

  function fit(start, end) {
    return 'translate(' + (start.x - end.x) + 'px,' + (start.y - end.y) + 'px) ' +
      'scale(' + start.width / end.width + ',' + start.height / end.height + ')';
  }

  // Express the previous painted cover in the coordinate system of its
  // moving parent. This also lets a new gesture take over halfway through.
  function relativeCover(start, end) {
    const sx = end.width / start.width, sy = end.height / start.height;
    const c = start.cover;
    return {
      x: end.x + (c.x - start.x) * sx, y: end.y + (c.y - start.y) * sy,
      width: c.width * sx, height: c.height * sy
    };
  }

  function division(origin, source, copy, vertical, sign, lag, delay, add, play) {
    const marked = !!(origin.cover && source.cover && copy.cover);
    const face = marked ? origin.cover : origin;
    const size = vertical ? face.height : face.width;
    const room = vertical ? origin.height : origin.width;
    const scale = Math.min(.76, room * .40 / size);
    const half = sign * (size * scale / 2 + Math.min(5, room * .045));
    const surface = document.createElement('div');
    surface.className = 'ss-division';
    place(surface, origin);
    add(surface);
    const center = face.x - origin.x + face.width / 2;
    const radius = Math.min(vertical ? 10 : 15, face.width / 3);
    const plain = pinch(center, radius, origin.height, 0);
    const kink = pinch(center, radius, origin.height, Math.min(vertical ? 4 : 7, origin.height * .1));
    play(surface, [
      {opacity: 0, clipPath: plain}, {opacity: 1, clipPath: plain, offset: 1/6},
      {opacity: 1, clipPath: kink, offset: .5}, {opacity: 1, clipPath: kink, offset: .7},
      {opacity: 0, clipPath: plain}
    ], 600, delay, 'linear');

    // Keep the labels of the original anchored in the collection. Only
    // the two covers share the small pause before the copy travels.
    if (marked) {
      play(source.el, [{backgroundColor: 'transparent'}, {backgroundColor: 'transparent', offset: .7}, {}],
        600, delay, 'linear');
      for (const sibling of copy.el.children) {
        if (sibling !== copy.cover.el) {
          play(sibling, [{opacity: 0}, {}], 180, delay + separate + travel + lag - 85);
        }
      }
    }
    function halfPath(destination, initial, side, duration) {
      const total = separate + duration;
      function pose(factor, offset) {
        return fit({
          x: initial.x + initial.width * (1 - factor) / 2 + (vertical ? 0 : offset),
          y: initial.y + initial.height * (1 - factor) / 2 + (vertical ? offset : 0),
          width: initial.width * factor, height: initial.height * factor
        }, destination);
      }
      const split = pose(scale, side * half);
      play(destination.el, [
        {transform: pose(1, 0), easing: 'ease-in'},
        {transform: pose(.97, 0), offset: 100 / total, easing: glide},
        {transform: split, offset: 300 / total},
        {transform: split, offset: separate / total, easing: glide},
        {transform: 'none'}
      ].map(frame => ({...frame, transformOrigin: 'top left'})), total, delay, 'linear');
    }
    halfPath(marked ? source.cover : source, marked ? relativeCover(origin, source) : origin, -1, settle);
    halfPath(marked ? copy.cover : copy, face, 1, travel + lag);
    return marked;
  }

  // A row boundary is a continuation of the line. Let the outgoing edge
  // recede while the next edge arrives, keeping the intervening cards clear.
  function wrap(old, item, delay, add, play) {
    const ghost = departure(old);
    add(ghost);
    const full = 'inset(-5px)';
    const left = 'inset(-5px 100% -5px -5px)';
    const right = 'inset(-5px -5px -5px 100%)';
    const forward = old.x > item.x;
    const edge = (forward ? 1 : -1) * Math.min(12, item.width * .08);
    play(ghost, [
      {clipPath: full, opacity: old.opacity},
      {clipPath: forward ? right : left, transform: 'translateX(' + edge + 'px)', opacity: 0}
    ], 265, delay, glide);
    play(item.el, [
      {clipPath: forward ? left : right, transform: 'translateX(' + -edge + 'px)', opacity: 0},
      {clipPath: full, opacity: 1}
    ], 265, delay, glide);
  }

  function reflow(container, mutate, {from, copy} = {}) {
    // Capture the current painted positions before interrupting an earlier move.
    const before = measure(container, true);
    active.get(container)?.();
    const focus = document.activeElement;
    const index = [...before.values()].findIndex(item => item.el.contains(focus));
    mutate();
    const after = measure(container, false);
    restoreFocus(focus, index, before, after);
    if (reduced.matches || document.documentElement.dataset.motion === 'reduced' ||
        !container.animate) return;

    const ease = getComputedStyle(container).getPropertyValue('--ss-ease').trim() || 'ease-out';
    const animations = [], temporary = [];
    function add(el) {
      el.inert = true;
      el.setAttribute('aria-hidden', 'true');
      temporary.push(el);
      container.append(el);
    }
    function play(el, frames, duration, delay = 0, easing = ease) {
      animations.push(el.animate(frames, {duration, delay, easing, fill: 'both'}));
    }
    function stop() {
      if (active.get(container) !== stop) return;
      active.delete(container);
      preference.disconnect();
      reduced.removeEventListener('change', stop);
      container.removeEventListener('focusin', stop);
      for (const el of temporary) el.remove();
      for (const animation of animations) animation.cancel();
    }
    const preference = new MutationObserver(() => {
      if (document.documentElement.dataset.motion === 'reduced') stop();
    });
    preference.observe(document.documentElement, {attributeFilter: ['data-motion']});
    active.set(container, stop);
    reduced.addEventListener('change', stop);
    // A user tabbing into a landing card needs to see its actions at once.
    container.addEventListener('focusin', stop);

    for (const [key, item] of before) {
      if (after.has(key)) continue;
      const clone = departure(item);
      add(clone);
      play(clone, [
        {opacity: item.opacity, transform: 'scale(1)'},
        {opacity: 0, transform: 'scale(.88)'}
      ], 165);
    }
    const delay = temporary.length ? 165 : 0;
    const split = before.has(from) && after.has(from) && after.has(copy) && !before.has(copy);
    const order = [...after.keys()];
    const rows = new Map();
    for (const {y} of after.values()) if (!rows.has(y)) rows.set(y, rows.size);
    const vertical = container.hasAttribute('data-list') || rows.size === after.size;
    const stagger = item => vertical ? 0 : rows.get(item.y) % 2 * 54;
    const rtl = !vertical && getComputedStyle(container).direction === 'rtl';
    const forward = split && order.indexOf(copy) > order.indexOf(from);
    const marked = split && division(before.get(from), after.get(from), after.get(copy),
      vertical, forward !== rtl ? 1 : -1, stagger(after.get(copy)), delay, add, play);

    const previous = new Map([...before.keys()].map((key, index) => [key, index]));
    for (const [position, key] of order.entries()) {
      if (split && (key === copy || (key === from && !marked))) continue;
      const item = after.get(key);
      const old = before.get(key);
      const begin = delay + (split ? separate + stagger(item) : 0);
      if (!old) {
        play(item.el, [{opacity: 0, transform: 'scale(.93)'}, {}], 220, begin + 90);
        continue;
      }
      const dx = old.x - item.x, dy = old.y - item.y;
      const resizing = old.width !== item.width || old.height !== item.height;
      if (!vertical && !resizing && Math.abs(dx) > item.width * .8 &&
          Math.abs(dy) > item.height * .8 && Math.abs(previous.get(key) - position) === 1) {
        wrap(old, item, begin, add, play);
        continue;
      }
      if (old.cover && item.cover && !(split && key === from)) {
        const c = relativeCover(old, item);
        if (['x','y','width','height'].some(k => Math.abs(c[k] - item.cover[k]) > .1)) {
          play(item.cover.el, [
            {transformOrigin: 'top left', transform: fit(c, item.cover)},
            {transformOrigin: 'top left', transform: 'none'}
          ], settle);
        }
      }
      if (!dx && !dy && !resizing && old.opacity === '1') continue;
      play(item.el, [
        {transformOrigin: 'top left', transform: fit(old, item), opacity: old.opacity},
        {transformOrigin: 'top left', transform: 'none'}
      ], split ? 265 : 360, begin, glide);
    }
    Promise.all(animations.map(a => a.finished)).then(stop, stop);
  }
  ui.reflow = reflow;
})();
