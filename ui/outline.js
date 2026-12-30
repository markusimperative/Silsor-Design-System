// A document id names a destination even when the host reorders its pages.
(() => {
  'use strict';
  const api = window.Silsor ||= {};
  const mounted = new WeakMap();
  const filters = {all: 'All', heading: 'Headings', note: 'Notes', review: 'Reviews'};
  const paths = {
    all: 'M4 6h2m4 0h10M4 12h2m4 0h10M4 18h2m4 0h10',
    heading: 'M6 5v14M18 5v14M6 12h12',
    note: 'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6',
    review: 'M5 6h8M5 11h5M5 16h3M12 19l1-4 6-6 3 3-6 6-4 1Z',
    arrow: 'M9 5l7 7-7 7'
  };
  let serial = 0;

  function element(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ss-icon');
    svg.setAttribute('data-size', 'small');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }

  api.outline = function outline(root) {
    if (mounted.has(root)) return mounted.get(root);
    const listeners = new AbortController();
    const on = (target, type, fn) => target.addEventListener(type, fn, {signal: listeners.signal});
    const options = element('div', 'ss-outline-filters');
    const view = element('div', 'ss-outline-scroll');
    const empty = element('div', 'ss-outline-empty');
    const rows = new Map();
    const choices = new Map();
    let entries = new Map(), filter = 'all', current, marker, exploring;
    const name = 'ss-outline-filter-' + ++serial;

    options.setAttribute('role', 'group');
    options.setAttribute('aria-label', 'Show in outline');
    for (const [kind, label] of Object.entries(filters)) {
      const field = element('label');
      const radio = element('input');
      radio.type = 'radio';
      radio.name = name;
      radio.value = kind;
      radio.checked = kind === filter;
      field.append(radio, icon(kind), label);
      options.append(field);
      choices.set(kind, new Map());
    }
    empty.setAttribute('role', 'status');
    root.append(options, view, empty);

    // Keep the host viewport still, including when a hidden tab becomes visible.
    function reveal() {
      const focus = document.activeElement;
      const target = view.contains(focus) && (exploring || focus.matches(':focus-visible')) ? focus : marker;
      if (!target || !view.clientHeight) return;
      const box = view.getBoundingClientRect(), item = target.getBoundingClientRect();
      if (item.top < box.top) view.scrollTop += item.top - box.top;
      else if (item.bottom > box.bottom) view.scrollTop += item.bottom - box.bottom;
    }
    const observer = new ResizeObserver(reveal);
    observer.observe(view);

    function paint(focus = document.activeElement) {
      const active = entries.get(current);
      const path = new Set();
      for (let item = active; item; item = item.parent) path.add(item.id);
      let next;
      for (const [id, row] of rows) {
        row.visible = !row.parent || (row.parent.visible && !row.parent.branch.inert);
        if (row.visible && path.has(id)) next = row.target;
        if (!row.branch) continue;
        const auto = filter !== 'all' || path.has(id) || row.item.page === active?.page;
        const open = choices.get(filter).get(id) ?? (auto || row.branch.contains(focus));
        row.toggle.setAttribute('aria-expanded', String(open));
        row.branch.inert = !open;
      }
      if (marker !== next) {
        if (marker) {
          observer.unobserve(marker);
          marker.removeAttribute('aria-current');
        }
        marker = next;
        if (marker) {
          marker.setAttribute('aria-current', 'location');
          observer.observe(marker);
        }
      }
      reveal();
    }

    function addBranch(row) {
      const toggle = row.toggle = element('button', 'ss-outline-toggle');
      const branch = row.branch = element('div', 'ss-outline-branch');
      toggle.type = 'button';
      toggle.setAttribute('aria-label', 'Toggle ' + row.item.label);
      toggle.setAttribute('aria-controls', branch.id = 'ss-outline-group-' + ++serial);
      toggle.append(icon('arrow'));
      row.target.before(toggle);
      row.list = element('ul');
      branch.append(row.list);
      row.node.append(branch);
    }

    function draw() {
      const focused = document.activeElement;
      const prior = [...rows.values()].filter(row => row.visible);
      const index = prior.findIndex(row => row.target === focused || row.toggle === focused);
      const list = element('ul');
      list.setAttribute('aria-label', 'Document outline');
      rows.clear();
      for (const item of entries.values()) {
        if (filter !== 'all' && item.kind !== filter) continue;
        // A filter promotes each match to its nearest matching ancestor.
        let ancestor = item.parent;
        while (ancestor && !rows.has(ancestor.id)) ancestor = ancestor.parent;
        const parent = ancestor && rows.get(ancestor.id);
        if (parent && !parent.branch) addBranch(parent);
        const node = element('li');
        const line = element('div', 'ss-outline-row');
        const target = element('button', 'ss-outline-target');
        const label = element('span');
        const number = element('span', 'ss-outline-page');
        const depth = parent ? parent.depth + 1 : 0;
        line.style.setProperty('--ss-level', depth);
        line.dataset.ssKind = item.kind;
        line.dataset.ssId = item.id;
        target.type = 'button';
        target.setAttribute('aria-label', item.label + ', ' + item.kind + ', page ' + item.page);
        if (item.kind !== 'heading') target.append(icon(item.kind));
        label.textContent = item.label;
        number.textContent = item.page;
        target.append(label);
        if (item.page !== parent?.item.page) target.append(number);
        line.append(target);
        node.append(line);
        (parent?.list || list).append(node);
        rows.set(item.id, {item, parent, depth, node, target});
      }

      view.replaceChildren(list);
      empty.textContent = rows.size ? '' : filter === 'all' ? 'No entries' : 'No ' + filters[filter].toLowerCase();
      paint(rows.get(prior[index]?.item.id)?.target);
      if (index < 0) return;
      // Preserve the actual action. On removal prefer the next surviving neighbour.
      let match;
      for (let i = 0; i < prior.length && !match; i++) {
        for (const old of [prior[index + i], prior[index - i]]) {
          const row = old && rows.get(old.item.id);
          if (row?.visible) { match = row; break; }
        }
      }
      const action = prior[index].toggle === focused && match?.toggle;
      (action || match?.target || list.querySelector('.ss-outline-target') || options.querySelector(':checked'))
        .focus({preventScroll: true});
      reveal();
    }

    function toggle(row) {
      if (row.branch.contains(document.activeElement)) row.toggle.focus({preventScroll: true});
      choices.get(filter).set(row.item.id, row.branch.inert);
      paint();
    }

    const rowAt = target => rows.get(target.closest('.ss-outline-row')?.dataset.ssId);
    on(options, 'change', e => {
      filter = e.target.value;
      view.scrollTop = 0;
      draw();
    });
    on(view, 'click', e => {
      const row = rowAt(e.target);
      if (!row?.visible) return;
      if (e.target.closest('.ss-outline-toggle')) toggle(row);
      else if (e.target.closest('.ss-outline-target')) root.dispatchEvent(new CustomEvent('ss-navigate', {
        bubbles: true, detail: {id: row.item.id}
      }));
    });
    on(view, 'keydown', e => {
      const row = rowAt(e.target);
      if (!row?.visible || e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      const visible = [...rows.values()].filter(item => item.visible);
      const index = visible.indexOf(row);
      const rtl = getComputedStyle(view).direction === 'rtl';
      let next;
      switch (e.key) {
        case 'ArrowUp': next = visible[index - 1]; break;
        case 'ArrowDown': next = visible[index + 1]; break;
        case 'Home': next = visible[0]; break;
        case 'End': next = visible.at(-1); break;
        case rtl ? 'ArrowLeft' : 'ArrowRight':
          if (row.branch?.inert) toggle(row);
          else if (row.branch) next = visible[index + 1];
          break;
        case rtl ? 'ArrowRight' : 'ArrowLeft':
          if (row.branch && !row.branch.inert) toggle(row);
          else next = row.parent;
          break;
        default: return;
      }
      e.preventDefault();
      next?.target.focus({preventScroll: true});
      reveal();
    });
    on(view, 'focusin', () => { exploring = true; });
    // Retire a temporarily held branch once keyboard focus leaves it.
    on(view, 'focusout', () => queueMicrotask(() => {
      if (!listeners.signal.aborted) paint();
    }));
    for (const event of ['transitionend', 'transitioncancel']) {
      on(view, event, e => { if (e.propertyName === 'grid-template-rows') reveal(); });
    }

    const controller = {
      set(items) {
        const next = new Map();
        function add(list, parent) {
          for (const {id, label, page, kind, children} of list) {
            if (typeof id !== 'string' || !id || next.has(id)) throw new TypeError('Expected unique outline id strings.');
            if (kind === 'all' || !choices.has(kind)) throw new TypeError('Expected a heading, note or review.');
            const entry = {id, label, page, kind, parent};
            next.set(id, entry);
            if (children) add(children, entry);
          }
        }
        add(items);
        entries = next;
        if (!entries.has(current)) current = undefined;
        for (const decisions of choices.values()) {
          for (const id of decisions.keys()) if (!entries.has(id)) decisions.delete(id);
        }
        draw();
      },
      follow(id) {
        const next = entries.has(id) ? id : undefined;
        if (current === next) return;
        current = next;
        // A click can leave focus on a title while the reader scrolls away.
        exploring = false;
        paint();
      },
      destroy() {
        listeners.abort();
        observer.disconnect();
        root.replaceChildren();
        mounted.delete(root);
      }
    };
    mounted.set(root, controller);
    return controller;
  };
})();
