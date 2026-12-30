(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounted = new WeakMap();
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => preference.matches || document.documentElement.dataset.motion === 'reduced';
  const bounded = value => Math.max(.1, Math.min(4, value));

  // Paint ranges without replacing text nodes or changing the native selection.
  // A document can host more than one reader.
  function colour(name, ranges, show) {
    if (!CSS.highlights || !ranges.length) return;
    let layer = CSS.highlights.get(name);
    if (!layer) {
      if (!show) return;
      layer = new Highlight();
      layer.priority = name === 'ss-result' ? 1 : 0;
      CSS.highlights.set(name, layer);
    }
    for (const range of ranges) layer[show ? 'add' : 'delete'](range);
    if (!layer.size) CSS.highlights.delete(name);
  }

  function search(pages, query) {
    const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
    const hits = [];
    // A phrase may span emphasis or a link within the same paragraph.
    for (const page of pages) {
      const tree = document.createTreeWalker(page, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let text = '', parts = [], block;
      function flush() {
        let i = 0;
        for (const match of text.matchAll(pattern)) {
          const start = match.index, end = start + match[0].length;
          while (parts[i].end <= start) i++;
          const from = parts[i];
          while (parts[i].end < end) i++;
          const range = new Range();
          range.setStart(from.node, start - from.start);
          range.setEnd(parts[i].node, end - parts[i].start);
          if (range.getClientRects().length) hits.push(range);
        }
        text = '';
        parts = [];
      }
      while (tree.nextNode()) {
        const node = tree.currentNode;
        if (node.nodeName === 'BR') flush();
        if (node.nodeType !== Node.TEXT_NODE || !node.length) continue;
        const el = node.parentElement;
        if (el.closest('[hidden], [aria-hidden="true"], [data-ss-ignore], script, style, textarea, select')) continue;
        const parent = el.closest('p,div,li,td,th,h1,h2,h3,h4,h5,h6,blockquote,figcaption,section,article');
        if (block !== parent) flush();
        block = parent;
        parts.push({node, start: text.length, end: text.length + node.length});
        text += node.data;
      }
      flush();
    }
    return hits;
  }

  api.reader = function reader(view) {
    if (mounted.has(view)) return mounted.get(view);
    const stack = view.querySelector(':scope > [data-ss-content]');
    if (!stack) throw new TypeError('Expected a direct child with data-ss-content');
    const track = document.createElement('div');
    track.className = 'ss-reader-track';
    stack.before(track);
    track.append(stack);
    const initial = {left: stack.style.left, top: stack.style.top, transform: stack.style.transform};
    const listeners = new AbortController();
    const on = (el, name, fn, passive = true) => el.addEventListener(name, fn, {passive, signal: listeners.signal});
    const emit = (name, detail) => view.dispatchEvent(new CustomEvent(name, {bubbles: true, detail}));
    let pages, width, height, gutter, left, viewportWidth;
    let scale = 1, fitting = false, position, frame = 0, target, idle, speed = 0;
    let query = '', ranges = [], selected = -1, origin;
    const center = () => view.clientWidth / 2;
    const readingLine = () => view.clientHeight / 3;
    const pageFor = key => pages.find(page => page.dataset.key === key);
    const fitScale = () => bounded((view.clientWidth - 2 * gutter) / width);

    function read() {
      const y = (view.scrollTop + readingLine() - gutter) / scale;
      let page = pages.findLast(p => p.offsetTop <= y) || pages[0];
      if (view.scrollTop > 0 && view.scrollHeight - view.clientHeight - view.scrollTop < 1) page = pages.at(-1);
      const key = page?.dataset.key;
      const changed = key !== position?.key || scale !== position?.scale;
      position = {key, scale, fitting, start: view.scrollTop === 0, x: (view.scrollLeft + center() - left) / scale,
        y: y - (page?.offsetTop || 0)};
      if (changed) emit('ss-reading', {key, scale});
    }

    // A clipped track owns the painted extent, even below 100% zoom.
    function draw(value, x, y, anchorX, anchorY) {
      scale = value;
      left = Math.max(gutter, center() - width * scale / 2);
      track.style.width = Math.ceil(width * scale + gutter * 2) + 'px';
      track.style.height = Math.ceil(height * scale + gutter * 2) + 'px';
      stack.style.left = left + 'px';
      stack.style.top = gutter + 'px';
      stack.style.transform = 'scale(' + scale + ')';
      view.scrollTo({left: left + x * scale - anchorX, top: gutter + y * scale - anchorY, behavior: 'instant'});
      read();
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = speed = 0;
      target = null;
    }
    function travel(to, point, ax = center(), ay = view.clientHeight / 2, instant = false) {
      // Repeated wheel or slider input should carry forward the current speed.
      const velocity = speed;
      stop();
      const from = scale;
      const x = (view.scrollLeft + ax - left) / from;
      const y = (view.scrollTop + ay - gutter) / from;
      const end = point || {x, y};
      const duration = Math.min(410, 220 + 4 * Math.sqrt(Math.abs(end.y - y) * scale + Math.abs(to - from) * width));
      const start = performance.now();
      const carry = Math.sign(to - from) * Math.max(0, Math.min(2.5 * Math.abs(to - from),
        Math.sign(to - from) * velocity * duration));
      target = to;
      function tick(time) {
        const t = instant || reduced() ? 1 : Math.max(0, Math.min(1, (time - start) / duration));
        const p = t * t * (3 - 2 * t);
        if (t === 1) stop();
        else {
          speed = ((to - from) * 6 * t * (1 - t) + carry * (1 - t) * (1 - 3 * t)) / duration;
          frame = requestAnimationFrame(tick);
        }
        const value = t === 1 ? to : from + (to - from) * p + carry * t * (1 - t) ** 2;
        draw(value, x + (end.x - x) * p, y + (end.y - y) * p, ax, ay);
      }
      tick(start);
    }
    function restore(snap, instant = false) {
      const page = pageFor(snap.key) || pages[0];
      fitting = snap.fitting;
      const top = snap.start && page === pages[0];
      travel(fitting ? fitScale() : snap.scale, {x: snap.x, y: top ? 0 : (page?.offsetTop || 0) + snap.y},
        center(), top ? gutter : readingLine(), instant);
    }
    function results() {
      emit('ss-results', {index: selected + 1, count: ranges.length});
    }
    function resetRanges() {
      colour('ss-matches', ranges, false);
      if (selected >= 0) colour('ss-result', [ranges[selected]], false);
      ranges = [];
      selected = -1;
    }
    // Let an outline target the same reading line and interruptible travel as Find.
    function reveal(range) {
      if (!range || !stack.contains(range.commonAncestorContainer)) return false;
      const b = (api.rangeRects?.(range) || range.getClientRects())[0];
      if (!b) return false;
      const base = stack.getBoundingClientRect();
      travel(scale, {x: (b.left + b.width / 2 - base.left) / scale,
        y: (b.top + b.height / 2 - base.top) / scale}, center(), readingLine());
      return true;
    }
    function visit(index, scroll = true) {
      if (selected >= 0) colour('ss-result', [ranges[selected]], false);
      selected = index;
      if (selected >= 0) {
        const match = ranges[selected];
        colour('ss-result', [match], true);
        if (scroll) reveal(match);
      }
      results();
    }
    function refresh(reindex = true) {
      stop();
      pages = [...stack.children].filter(p => p.hasAttribute('data-key') && !p.hidden);
      width = stack.offsetWidth || 1;
      height = stack.offsetHeight;
      viewportWidth = view.clientWidth;
      gutter = parseFloat(getComputedStyle(track).paddingTop);
      if (position) restore(position, true);
      else draw(scale, width / 2, 0, center(), gutter);
      if (query && reindex) {
        const previous = ranges[selected], index = selected;
        resetRanges();
        ranges = search(pages, query);
        colour('ss-matches', ranges, true);
        const same = ranges.findIndex(r => r.startContainer === previous?.startContainer && r.startOffset === previous.startOffset);
        visit(same < 0 ? Math.min(Math.max(0, index), ranges.length - 1) : same, false);
      }
    }
    function clear() {
      if (!query) return;
      query = '';
      resetRanges();
      restore(origin);
      origin = null;
      results();
    }

    const controller = {
      get scale() { return scale; },
      get targetScale() { return target ?? scale; },
      get current() { return position?.key; },
      zoom(value) {
        if (!Number.isFinite(value)) return;
        fitting = false;
        travel(bounded(value));
      },
      fit() {
        fitting = true;
        travel(fitScale());
      },
      go(key) {
        const page = pageFor(String(key));
        if (page) travel(scale, {x: (view.scrollLeft + center() - left) / scale, y: page.offsetTop}, center(), gutter);
      },
      refresh: () => refresh(),
      reveal,
      snapshot() { read(); return {...position}; },
      restore,
      find(value) {
        const next = value.trim();
        if (!next) return clear();
        if (!query) origin = controller.snapshot();
        stop();
        resetRanges();
        query = next;
        ranges = search(pages, query);
        colour('ss-matches', ranges, true);
        visit(ranges.length ? 0 : -1);
      },
      step(delta) {
        if (ranges.length) visit((selected + Math.sign(delta) + ranges.length) % ranges.length);
      },
      clear,
      destroy() {
        if (!mounted.delete(view)) return;
        stop();
        clearTimeout(idle);
        listeners.abort();
        resize.disconnect();
        resetRanges();
        view.removeAttribute('data-ss-scrolling');
        Object.assign(stack.style, initial);
        track.replaceWith(stack);
      }
    };
    mounted.set(view, controller);
    const resize = new ResizeObserver(() => {
      if (!view.clientWidth || !stack.offsetWidth) return;
      if (width !== stack.offsetWidth || height !== stack.offsetHeight) refresh();
      else if (viewportWidth !== view.clientWidth) refresh(false);
      else read(); // A folded ribbon changes available height, not the scroll offset.
    });
    resize.observe(view);
    resize.observe(stack);
    on(view, 'scroll', () => {
      view.setAttribute('data-ss-scrolling', '');
      clearTimeout(idle);
      idle = setTimeout(() => view.removeAttribute('data-ss-scrolling'), 500);
      read();
    });
    on(view, 'pointerdown', stop);
    on(view, 'keydown', e => {
      if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) stop();
    });
    on(view, 'wheel', e => {
      if (!e.ctrlKey || !e.deltaY) return stop();
      e.preventDefault();
      const b = view.getBoundingClientRect();
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.clientHeight : 1);
      fitting = false;
      travel(bounded((target || scale) * Math.exp(-delta * .0015)), null,
        e.clientX - b.left - view.clientLeft, e.clientY - b.top - view.clientTop);
    }, false);
    refresh();
    return controller;
  };
})();
