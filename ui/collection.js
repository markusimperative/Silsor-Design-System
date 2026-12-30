// Animate an ordinary synchronous DOM update. The caller owns the data and order.
(() => {
  const ui = window.Silsor ||= {};
  const active = new WeakMap();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.28,0,.2,1)';

  function measure(container, withOpacity) {
    const items = new Map();
    const box = container.getBoundingClientRect();
    const left = box.left + container.clientLeft - container.scrollLeft;
    const top = box.top + container.clientTop - container.scrollTop;
    for (const el of container.children) {
      if (!el.hasAttribute('data-key') || el.hidden) continue;
      const {x, y, width, height} = el.getBoundingClientRect();
      if (!width || !height) continue;
      const opacity = withOpacity ? getComputedStyle(el).opacity : undefined;
      items.set(el.dataset.key, {el, x: x - left, y: y - top, width, height, opacity});
    }
    return items;
  }

  function restoreFocus(container, focus, index, after) {
    // A DOM move can blur a button. Respect any focus set explicitly by the caller.
    if (index < 0 || document.activeElement !== document.body) return;
    if (container.contains(focus)) {
      focus.focus({preventScroll: true});
      return;
    }
    const next = [...after.values()][Math.min(index, after.size - 1)]?.el;
    if (!next) return;
    const target = next.tabIndex >= 0 ? next : next.querySelector(
      'button:enabled, a[href], input:enabled, [tabindex="0"]'
    );
    target?.focus({preventScroll: true});
  }

  function place(node, box, padding = 0) {
    Object.assign(node.style, {
      left: box.x - padding + 'px', top: box.y - padding + 'px',
      width: box.width + 2 * padding + 'px', height: box.height + 2 * padding + 'px'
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
  function pinch(horizontal, depth) {
    const points = [[0,0],[39,0],[50,depth],[61,0],[100,0],[100,100],
      [61,100],[50,100-depth],[39,100],[0,100]];
    return 'polygon(' + points.map(([x,y]) =>
      horizontal ? x + '% ' + y + '%' : y + '% ' + x + '%'
    ).join(',') + ')';
  }

  function division(origin, source, copy, add, play) {
    const surface = document.createElement('div');
    surface.className = 'ss-division';
    place(surface, origin, 5);
    add(surface);
    const dx = copy.x - source.x, dy = copy.y - source.y;
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const length = horizontal ? origin.width : origin.height;
    const spread = Math.min(.38, length * .5 / Math.max(1, Math.abs(dx), Math.abs(dy)));
    const tx = ((source.x + copy.x) / 2 - origin.x) * spread;
    const ty = ((source.y + copy.y) / 2 - origin.y) * spread;
    const stretch = 1 + Math.max(Math.abs(dx), Math.abs(dy)) * spread / length;
    const end = 'translate(' + tx + 'px,' + ty + 'px) ' +
      (horizontal ? 'scaleX(' : 'scaleY(') + stretch + ')';
    play(surface, [
      {opacity: 0, transform: 'none', clipPath: pinch(horizontal, 0)},
      {opacity: .94, clipPath: pinch(horizontal, 4), offset: .36},
      {opacity: .92, clipPath: pinch(horizontal, 7), offset: .72},
      {opacity: 0, transform: end, clipPath: pinch(horizontal, 7)}
    ], 240);
  }

  function reflow(container, mutate, {from, copy} = {}) {
    // Capture the current painted positions before interrupting an earlier move.
    const before = measure(container, true);
    active.get(container)?.();
    const focus = document.activeElement;
    const index = [...before.values()].findIndex(item => item.el.contains(focus));
    mutate();
    const after = measure(container, false);
    restoreFocus(container, focus, index, after);
    if (reduced.matches || document.documentElement.dataset.motion === 'reduced' ||
        !container.animate) return;

    const animations = [], temporary = [];
    function add(el) {
      el.inert = true;
      el.setAttribute('aria-hidden', 'true');
      temporary.push(el);
      container.append(el);
    }
    function play(el, frames, duration, delay = 0) {
      animations.push(el.animate(frames, {duration, delay, easing: ease, fill: 'both'}));
    }
    function stop() {
      if (active.get(container) !== stop) return;
      active.delete(container);
      preference.disconnect();
      reduced.removeEventListener('change', stop);
      for (const el of temporary) el.remove();
      for (const animation of animations) animation.cancel();
    }
    const preference = new MutationObserver(() => {
      if (document.documentElement.dataset.motion === 'reduced') stop();
    });
    preference.observe(document.documentElement, {attributeFilter: ['data-motion']});
    active.set(container, stop);
    reduced.addEventListener('change', stop);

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
    if (split) division(before.get(from), after.get(from), after.get(copy), add, play);

    for (const [key, item] of after) {
      const daughter = split && key === copy;
      const old = before.get(daughter ? from : key);
      if (!old) {
        play(item.el, [{opacity: 0, transform: 'scale(.93)'}, {}], 220, delay + 90);
        continue;
      }
      const dx = old.x - item.x, dy = old.y - item.y;
      const sx = old.width / item.width, sy = old.height / item.height;
      if (!daughter && !dx && !dy && sx === 1 && sy === 1 && old.opacity === '1') continue;
      const start = {
        transformOrigin: 'top left',
        transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')',
        opacity: daughter ? 0 : old.opacity
      };
      const frames = [start];
      if (daughter) frames.push({opacity: 1, offset: .42});
      frames.push({transformOrigin: 'top left', transform: 'none'});
      play(item.el, frames, split ? 485 : 360, delay);
    }
    Promise.all(animations.map(a => a.finished)).then(stop, stop);
  }
  ui.reflow = reflow;
})();
