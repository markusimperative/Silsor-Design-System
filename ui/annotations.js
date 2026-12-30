// The reader owns scrolling and magnification. This layer stays at interface scale.
(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounted = new WeakMap();
  const edge = 6, gap = 8, tagHeight = 30, pitch = tagHeight + 6;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const icon = path => '<svg class="ss-icon" data-size="small" viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
  const note = icon('M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6');
  const review = icon('M5 6h8M5 11h5M5 16h3M12 19l1-4 6-6 3 3-6 6-4 1Z');
  let serial = 0;

  function mark({item, kind}, show, active = false) {
    if (!CSS.highlights) return;
    const name = 'ss-annotation-' + kind + (active ? '-active' : '');
    if (show && !CSS.highlights.has(name)) CSS.highlights.set(name, new Highlight());
    const layer = CSS.highlights.get(name);
    if (!layer) return;
    if (show) layer.add(item.range);
    else if (layer.delete(item.range) && !layer.size) CSS.highlights.delete(name);
  }

  // Subtract one slot per tag. Merge out-of-order neighbours at their mean,
  // then restore the spacing. A pair on the same line straddles its anchor.
  function pack(rows, height) {
    const groups = [];
    rows.forEach(({y}, index) => {
      let block = {sum: y - tagHeight / 2 - index * pitch, count: 1};
      while (groups.length && groups.at(-1).top > block.sum / block.count) {
        const last = groups.pop();
        block.sum += last.sum;
        block.count += last.count;
      }
      block.top = block.sum / block.count;
      groups.push(block);
    });
    let i = 0;
    const limit = height - edge - tagHeight - (rows.length - 1) * pitch;
    for (const group of groups) {
      const start = clamp(group.top, edge, limit);
      for (let j = 0; j < group.count; j++, i++) rows[i].top = Math.round(start + pitch * i);
    }
  }

  api.annotations = function annotations(view) {
    if (mounted.has(view)) return mounted.get(view);
    const stack = view.querySelector('[data-ss-content]');
    if (!stack) throw new TypeError('Expected reader content with data-ss-content');
    const events = new AbortController();
    const on = (el, name, fn, capture = false) => el.addEventListener(name, fn, {capture, signal: events.signal});
    const emit = (id, action, variant) => view.dispatchEvent(
      new CustomEvent('ss-annotation', {bubbles: true, detail: {id, action, variant}}));
    const layer = document.createElement('div');
    layer.className = 'ss-annotations';
    layer.setAttribute('data-ss-ignore', '');
    layer.innerHTML = `
      <div class="ss-annotation-layer">
        <svg aria-hidden="true" width="100%" height="100%"></svg>
        <div class="ss-annotation-rail" role="group" aria-label="Annotations"></div>
        <div class="ss-annotation-panel" role="dialog" tabindex="-1" hidden>
          <div class="ss-annotation-heading">
            <strong></strong>
            <button type="button" class="ss-button" data-style="icon" data-command="close" aria-label="Close annotation">${icon('M6 6l12 12M6 18 18 6')}</button>
          </div>
          <div class="ss-annotation-body">
            <p></p>
            <div class="ss-annotation-options">
              <button type="button" class="ss-button" data-command="original">Original</button>
              <button type="button" class="ss-button" data-style="icon" data-command="prev" aria-label="Previous variant">${icon('M15 5l-7 7 7 7')}</button>
              <span></span>
              <button type="button" class="ss-button" data-style="icon" data-command="next" aria-label="Next variant">${icon('M9 5l7 7-7 7')}</button>
            </div>
            <div class="ss-annotation-quote" role="status" aria-atomic="true"><div></div></div>
          </div>
          <div class="ss-annotation-actions">
            <button type="button" class="ss-button" data-style="quiet" data-command="remove">Remove</button>
            <button type="button" class="ss-button" data-style="primary" data-command="done">Done</button>
          </div>
        </div>
      </div>`;
    view.prepend(layer);
    const surface = layer.firstElementChild;
    const [paths, rail, panel] = surface.children;
    const [heading, body] = panel.children;
    const [comment, options, quote] = body.children;
    const [original, prev, count, next] = options.children;
    panel.id = 'ss-annotation-panel-' + ++serial;
    const markers = document.createElementNS(paths.namespaceURI, 'defs');
    markers.innerHTML = ['note', 'review'].map(kind =>
      `<marker id="${panel.id}-${kind}" data-kind="${kind}" refX="2" refY="2" markerWidth="4" markerHeight="4"><circle cx="2" cy="2" r="1.7"/></marker>`
    ).join('');
    let entries = new Map(), active, pending, choice, showOriginal, frame, revision = 0;
    const variant = () => showOriginal ? 0 : choice;
    const focus = el => el.focus({preventScroll: true});

    function sizeQuote() {
      if (!panel.hidden && !quote.hidden) quote.style.height = quote.firstElementChild.offsetHeight + 'px';
    }
    function compare() {
      const {range, variants} = active.item;
      original.setAttribute('aria-pressed', String(showOriginal));
      count.textContent = choice + ' / ' + variants.length;
      quote.setAttribute('aria-label', showOriginal ? 'Original' : 'Variant ' + choice + ' of ' + variants.length);
      const text = showOriginal ? range.toString() : variants[choice - 1];
      if (quote.firstElementChild.textContent !== text) {
        // Keep one live region and one visible revision, even on rapid skips.
        const line = document.createElement('div');
        line.textContent = text;
        quote.replaceChildren(line);
      }
      sizeQuote();
      quote.scrollTop = 0;
    }
    function describe() {
      const {label, text, variants} = active.item;
      panel.dataset.kind = active.kind;
      panel.setAttribute('aria-label', label);
      heading.firstElementChild.textContent = label;
      comment.textContent = text || '';
      comment.hidden = !text;
      options.hidden = quote.hidden = !variants?.length;
      choice = Math.min(choice || 1, variants?.length || 0);
      if (choice) {
        prev.disabled = next.disabled = variants.length === 1;
        compare();
      }
    }
    async function fadeOut(turn) {
      panel.inert = true;
      panel.removeAttribute('data-ss-open');
      const exits = panel.getAnimations().filter(a => a.transitionProperty === 'opacity');
      if (exits.length) await Promise.allSettled(exits.map(a => a.finished));
      if (turn === revision) panel.hidden = true;
    }
    function dismiss(action = 'close', restore = true) {
      pending = null;
      if (!active) return;
      const {tag, item} = active;
      active.path.removeAttribute('data-active');
      mark(active, false, true);
      active = null;
      tag.setAttribute('aria-expanded', 'false');
      fadeOut(++revision);
      if (restore) focus(tag.hidden ? view : tag);
      emit(item.id, action, variant());
    }
    function place(x, top, width, height, tagWidth, left, anchor, before, after) {
      const below = height - edge - top - tagHeight - gap;
      const above = top - gap - edge;
      // Prefer the margin. A displaced tag opens away from its own line.
      // On short readers use the side with more room for the actions.
      const outside = left ? x : width - x - tagWidth;
      const inside = width - outside - tagWidth;
      const outer = outside >= 212;
      const need = choice ? 208 : 136;
      const clearAbove = Math.min(above, top - before - gap);
      const clearBelow = Math.min(below, after - top - tagHeight - gap);
      const crowded = clearAbove < need && clearBelow < need;
      const beside = outer || (crowded && inside >= 164);
      // When another tag blocks the vertical path, tuck the panel diagonally
      // into the free corner so the source line and both tags are reachable.
      const corner = beside && !outer && Math.max(above, below) >= need;
      const flip = corner ? above > below :
        (clearBelow < need && clearAbove > clearBelow) || (clearAbove >= need && anchor > top + tagHeight);
      const side = beside && !corner;
      const available = side ? height - 2 * edge : flip ? above : below;
      const room = beside ? (outer ? outside : inside) - gap - edge :
        outside + tagWidth >= 186 ? outside + tagWidth - edge + gap : width - 2 * edge;
      panel.toggleAttribute('data-short', available < 264);
      panel.toggleAttribute('data-tight', available < 158);
      panel.style.maxHeight = Math.max(0, available) + 'px';
      panel.style.width = Math.min(276, room) + 'px';
      sizeQuote();
      const w = panel.offsetWidth, h = panel.offsetHeight;
      const px = beside ? left !== outer ? x + tagWidth + gap : x - w - gap :
        clamp(left ? x + tagWidth + gap - w : x - gap, edge, width - edge - w);
      const py = side ? clamp(top + (tagHeight - h) / 2, edge, height - edge - h) : top + tagHeight + gap;
      const vertical = flip ? 'bottom' : 'top', horizontal = left !== outer ? 'left' : 'right';
      panel.dataset.attach = corner ? vertical + '-' + horizontal : side ? horizontal : vertical;
      const tip = side ? clamp(top + tagHeight / 2 - py, 13, h - 13) : x + tagWidth / 2 - px;
      panel.style.setProperty('--ss-tip', tip + 'px');
      panel.style.left = px + 'px';
      panel.style.top = !side && flip ? '' : py + 'px';
      panel.style.bottom = !side && flip ? height - top + gap + 'px' : '';
    }

    function refresh() {
      if (!entries.size || events.signal.aborted) return;
      const bounds = layer.getBoundingClientRect(), page = stack.getBoundingClientRect();
      const width = view.clientWidth, height = view.clientHeight;
      const rightSpace = width + bounds.left - page.right, leftSpace = page.left - bounds.left;
      const left = rightSpace < edge && leftSpace > rightSpace;
      const margin = left ? leftSpace : rightSpace;
      const compact = margin < 120;
      const tight = compact && width < 360;
      const tagWidth = compact ? tight ? 24 : 28 : 98;
      const inset = compact ? tight ? 4 : edge : Math.round(margin - tagWidth - 16);
      const x = left ? inset : width - tagWidth - inset;
      const visible = [];
      for (const entry of entries.values()) {
        const {range} = entry.item;
        if (range.collapsed || !stack.contains(range.commonAncestorContainer)) continue;
        const rects = api.rangeRects ? api.rangeRects(range) : [...range.getClientRects()];
        const box = rects.find(b => b.width && b.height && b.bottom > bounds.top && b.top < bounds.top + height &&
          b.right > bounds.left && b.left < bounds.left + width);
        if (!box) continue;
        visible.push({entry, y: (box.top + box.bottom) / 2 - bounds.top,
          start: (left ? box.left : box.right) - bounds.left, line: box.bottom - bounds.top});
      }
      visible.sort((a, b) => a.y - b.y || (left ? b.start - a.start : a.start - b.start));
      pack(visible, height);
      surface.style.height = height + 'px';
      rail.toggleAttribute('data-ss-compact', compact);
      rail.style.left = x - 4 + 'px';
      rail.style.width = tagWidth + 8 + 'px';
      const shown = new Set(visible.map(row => row.entry));
      for (const entry of entries.values()) {
        entry.tag.hidden = !shown.has(entry);
        entry.path.style.display = entry.tag.hidden ? 'none' : '';
      }
      for (const row of visible) row.entry.tag.style.top = row.top + 'px';
      const opening = visible.find(row => row.entry === pending);
      if (opening) {
        rail.scrollTop = clamp(rail.scrollTop, opening.top + tagHeight + edge - height, opening.top - edge);
        active = pending;
        pending = null;
        choice = 1;
        showOriginal = false;
        active.tag.setAttribute('aria-expanded', 'true');
        mark(active, true, true);
        revision++;
        describe();
        panel.hidden = false;
        panel.inert = false;
        panel.scrollTop = body.scrollTop = 0;
      }
      const offset = rail.scrollTop;
      let current;
      for (const [i, {entry, start, line, top}] of visible.entries()) {
        const cy = top + tagHeight / 2 - offset;
        if (entry === active && cy >= 0 && cy <= height) current = {
          top: top - offset, line,
          before: i ? visible[i - 1].top + tagHeight - offset : 0,
          after: visible[i + 1] ? visible[i + 1].top - offset : height
        };
        const end = left ? x + tagWidth : x;
        const from = left ? Math.max(end + 3, start) : Math.min(end - 3, start);
        const bend = end + Math.sign(from - end) * Math.min(23, Math.abs(from - end) * .75);
        entry.path.setAttribute('d', `M${from} ${line}H${bend}C${end} ${line} ${bend} ${cy} ${end} ${cy}`);
        entry.path.toggleAttribute('data-active', active === entry);
      }
      if (current) place(x, current.top, width, height, tagWidth, left, current.line, current.before, current.after);
      else if (active) {
        const restore = panel.contains(document.activeElement);
        dismiss('close', false);
        if (restore) focus(view);
      }
      if (opening && active) {
        panel.setAttribute('data-ss-open', '');
        focus(panel);
        emit(active.item.id, 'open', variant());
      }
    }

    function set(items) {
      const old = [...entries.values()];
      const focused = panel.contains(document.activeElement) ? active :
        old.find(entry => entry.tag === document.activeElement);
      const fresh = new Map();
      for (const item of items) {
        const key = String(item.id);
        const tag = entries.get(key)?.tag || document.createElement('button');
        const path = entries.get(key)?.path || document.createElementNS(paths.namespaceURI, 'path');
        const kind = item.variants?.length ? 'review' : 'note';
        tag.dataset.kind = path.dataset.kind = kind;
        path.style.markerStart = 'url(#' + panel.id + '-' + kind + ')';
        tag.type = 'button';
        tag.className = 'ss-annotation-tag';
        tag.dataset.ssAnnotation = key;
        tag.dataset.number = String(item.number ?? fresh.size + 1);
        tag.title = item.label;
        tag.setAttribute('aria-label', item.label);
        tag.setAttribute('aria-controls', panel.id);
        tag.setAttribute('aria-haspopup', 'dialog');
        tag.setAttribute('aria-expanded', String(tag === active?.tag));
        tag.innerHTML = kind === 'review' ? review : note;
        const name = document.createElement('span');
        name.textContent = item.label;
        tag.append(name);
        fresh.set(key, {tag, path, item, kind});
      }
      const changed = entry => fresh.get(String(entry.item.id));
      for (const entry of old) mark(entry, false);
      if (pending) pending = changed(pending);
      if (active) {
        if (!changed(active)) dismiss('close', false);
        else {
          mark(active, false, true);
          active = changed(active);
          mark(active, true, true);
          describe();
        }
      }
      entries = fresh;
      rail.replaceChildren(...[...entries.values()].map(entry => entry.tag));
      paths.replaceChildren(markers, ...[...entries.values()].map(entry => entry.path));
      for (const entry of entries.values()) mark(entry, true);
      refresh();
      if (focused && !panel.contains(document.activeElement)) {
        const index = old.indexOf(focused);
        const neighbours = old.flatMap((_, n) => [old[index + n], old[index - n]]).filter(Boolean);
        focus(neighbours.map(changed).find(entry => entry && !entry.tag.hidden)?.tag || view);
      }
    }
    function open(id) {
      const entry = entries.get(String(id));
      if (!entry || entry === active) return;
      dismiss('close', false);
      pending = entry;
      refresh();
    }
    on(rail, 'click', e => {
      const tag = e.target.closest('.ss-annotation-tag');
      if (tag === active?.tag) dismiss();
      else if (tag) open(tag.dataset.ssAnnotation);
    });
    on(panel, 'click', e => {
      const action = e.target.closest('button')?.dataset.command;
      if (!active || !action) return;
      if (action === 'original') showOriginal = !showOriginal;
      else if (action === 'prev' || action === 'next') {
        const n = active.item.variants.length;
        choice = (choice - 1 + (action === 'next' ? 1 : -1) + n) % n + 1;
        showOriginal = false;
      } else return dismiss(action);
      compare();
    });
    on(layer, 'keydown', e => {
      if (active && !e.defaultPrevented && !e.isComposing && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        dismiss();
      }
    });
    function outside(e) {
      if (!layer.contains(e.target) || (!panel.contains(e.target) && !active?.tag.contains(e.target))) {
        dismiss('close', false);
      }
    }
    on(document, 'pointerdown', outside, true);
    on(document, 'focusin', outside);
    function schedule() {
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        refresh();
        if (entries.size && stack.getAnimations({subtree: true}).some(a => a.playState === 'running')) schedule();
      });
    }
    on(view, 'scroll', schedule);
    on(rail, 'scroll', schedule);
    on(stack, 'transitionrun', schedule);
    on(stack, 'animationstart', schedule);
    on(document.fonts, 'loadingdone', schedule);
    const resize = new ResizeObserver(schedule);
    for (const el of [view, stack, panel]) resize.observe(el);
    const changes = new MutationObserver(schedule);
    changes.observe(stack, {subtree: true, childList: true, characterData: true, attributes: true});
    const controller = {
      set, open, close: () => dismiss(), refresh,
      destroy() {
        if (!mounted.delete(view)) return;
        events.abort();
        resize.disconnect();
        changes.disconnect();
        cancelAnimationFrame(frame);
        if (layer.contains(document.activeElement)) focus(view);
        if (active) mark(active, false, true);
        for (const entry of entries.values()) mark(entry, false);
        layer.remove();
      }
    };
    mounted.set(view, controller);
    return controller;
  };
})();
