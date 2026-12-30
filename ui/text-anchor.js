(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounted = new WeakMap();
  const forced = matchMedia('(forced-colors: active)');

  // An empty editable block can have a line box but no text or break to measure.
  function emptyLine(block) {
    const box = block.getBoundingClientRect();
    if (!box.width || !block.offsetWidth) return [];
    const style = getComputedStyle(block);
    const scale = box.width / block.offsetWidth;
    const size = parseFloat(style.fontSize);
    const line = parseFloat(style.lineHeight) || size * 1.2;
    const left = box.left + scale * (block.clientLeft + parseFloat(style.paddingLeft));
    const right = box.right - scale * (parseFloat(style.borderRightWidth) + parseFloat(style.paddingRight));
    const align = style.textAlign;
    const rtl = style.direction === 'rtl';
    const atRight = align === 'right' || (align === 'end' ? !rtl : align !== 'left' && rtl);
    const x = align === 'center' ? (left + right) / 2 : atRight ? right : left;
    const y = box.top + scale * (block.clientTop + parseFloat(style.paddingTop) + (line - size) / 2);
    return [new DOMRect(x, y, 0, size * scale)];
  }

  function positions(source) {
    // At some line ends both adjacent runs give the same insertion point.
    return [...source.getClientRects()].filter((r, i, all) => r.height &&
      (!i || r.left !== all[i - 1].left || r.top !== all[i - 1].top || r.height !== all[i - 1].height));
  }

  function caretRects(range) {
    const boxes = positions(range);
    if (boxes.length) return boxes;

    // Measure a neighbouring boundary on a copy. Inserting a marker into the
    // text would split nodes and disturb the browser's composition and undo.
    let node = range.startContainer, offset = range.startOffset;
    if (node.nodeType === Node.ELEMENT_NODE && node.nodeName !== 'BR') {
      if (!node.childNodes.length) return emptyLine(node);
      const end = offset === node.childNodes.length;
      node = node.childNodes[end ? offset - 1 : offset];
      while (node.firstChild) node = end ? node.lastChild : node.firstChild;
      offset = end ? node.length : 0;
    }
    if (node.nodeType === Node.TEXT_NODE && offset === node.length &&
        node.data.endsWith('\n') && node.nextSibling) {
      node = node.nextSibling;
      offset = 0;
    }
    if (node.nodeName === 'BR') return positions(node);
    if (node.nodeType !== Node.TEXT_NODE) return [];
    if (!node.length && node.parentElement?.childNodes.length === 1) return emptyLine(node.parentElement);
    const probe = range.cloneRange();
    probe.setStart(node, offset);
    probe.collapse(true);
    // Plain text editing often represents each blank line as a lone newline.
    if (node.data[offset] === '\n') probe.setEnd(node, offset + 1);
    else if (offset === node.length && node.data.endsWith('\n')) probe.setStart(node, offset - 1);
    return positions(probe);
  }

  api.rangeRects = function rangeRects(range) {
    if (!range) return [];
    if (range.collapsed) return caretRects(range);
    const common = range.commonAncestorContainer;
    if (common.nodeType === Node.TEXT_NODE) return [...range.getClientRects()].filter(r => r.height && r.width);

    // A cross-paragraph Range can include whole article and inline element
    // bounds. Measure only selected text, pruning unselected subtrees.
    const tree = document.createTreeWalker(common, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, node => {
      if (!range.intersectsNode(node)) return NodeFilter.FILTER_REJECT;
      return node.nodeType === Node.TEXT_NODE ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    });
    const part = range.cloneRange(), rects = [];
    while (tree.nextNode()) {
      const text = tree.currentNode;
      part.setStart(text, text === range.startContainer ? range.startOffset : 0);
      part.setEnd(text, text === range.endContainer ? range.endOffset : text.length);
      for (const rect of part.getClientRects()) if (rect.height && rect.width) rects.push(rect);
    }
    return rects;
  };

  api.textAnchor = function textAnchor(root, {viewport = root.parentElement} = {}) {
    if (mounted.has(root)) return mounted.get(root);
    const marker = document.createElement('span');
    marker.className = 'ss-text-caret';
    marker.setAttribute('aria-hidden', 'true');
    marker.setAttribute('data-ss-ignore', '');
    marker.hidden = true;
    viewport.append(marker);
    root.dataset.ssTextAnchor = '';
    const listeners = new AbortController();
    const on = (el, name, fn, capture = false) =>
      el.addEventListener(name, fn, {passive: true, capture, signal: listeners.signal});
    let frame = 0, composing = false, touch = matchMedia('(pointer: coarse)').matches, active = false;

    function current() {
      const selection = document.getSelection();
      if (listeners.signal.aborted || selection?.rangeCount !== 1) return null;
      const range = selection.getRangeAt(0);
      return root.contains(range.commonAncestorContainer) ? range : null;
    }

    function hide() {
      if (marker.hidden) return;
      marker.hidden = true;
      root.dataset.ssTextAnchor = '';
    }

    function paint(range, caret) {
      const editor = document.activeElement;
      if (!caret || composing || touch || forced.matches || !document.hasFocus() ||
          !editor?.isContentEditable || !root.contains(editor) || !editor.contains(range.startContainer)) return hide();
      const view = viewport.getBoundingClientRect();
      const x = caret.left - view.left - viewport.clientLeft;
      const y = caret.top - view.top - viewport.clientTop;
      if (x < 0 || x >= viewport.clientWidth || y + caret.height <= 0 || y >= viewport.clientHeight) return hide();
      marker.style.left = x + viewport.scrollLeft + 'px';
      marker.style.top = y + viewport.scrollTop + 'px';
      marker.style.height = caret.height + 'px';
      marker.style.width = Math.min(3, Math.max(1.5, caret.height * .075)) + 'px';
      if (marker.hidden) {
        marker.hidden = false;
        root.dataset.ssTextAnchor = 'active';
      }
    }

    function refresh() {
      cancelAnimationFrame(frame);
      frame = 0;
      const range = current();
      if (!range && !active) return;
      active = !!range;
      const rects = api.rangeRects(range);
      // At a soft wrap the browser can report two possible insertion points.
      // Only it knows which side the pointer or arrow key came from.
      const caret = range?.collapsed && rects.length === 1 ? rects[0] : null;
      paint(range, caret);
      root.dispatchEvent(new CustomEvent('ss-text-anchor', {bubbles: true, detail: {range, rects, caret}}));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(refresh);
    }

    on(document, 'selectionchange', schedule);
    on(window, 'scroll', schedule, true);
    on(window, 'resize', schedule);
    on(window, 'blur', hide);
    on(window, 'focus', schedule);
    on(viewport, 'ss-reading', schedule);
    on(document.fonts, 'loadingdone', schedule);
    on(forced, 'change', schedule);
    on(root, 'focusin', schedule);
    on(root, 'focusout', () => { composing = false; hide(); });
    on(root, 'input', schedule);
    on(root, 'transitionend', schedule);
    on(root, 'compositionstart', () => { composing = true; hide(); });
    on(root, 'compositionend', () => { composing = false; schedule(); });
    on(root, 'pointerdown', e => {
      touch = e.pointerType !== 'mouse';
      hide();
      schedule();
    });
    const resize = new ResizeObserver(schedule);
    resize.observe(root);
    resize.observe(viewport);
    const controller = {
      get range() { return current(); },
      refresh,
      destroy() {
        if (listeners.signal.aborted) return;
        listeners.abort();
        resize.disconnect();
        cancelAnimationFrame(frame);
        active = false;
        marker.remove();
        delete root.dataset.ssTextAnchor;
        mounted.delete(root);
      }
    };
    mounted.set(root, controller);
    refresh();
    return controller;
  };
})();
