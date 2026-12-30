window.testAnnotations = async ({check, expect, fixture, frame, settle}) => {
  const view = document.createElement('div');
  view.className = 'ss-reader';
  view.tabIndex = 0;
  view.style.cssText = 'height:340px;width:620px;--ss-page-width:300px';
  view.innerHTML = '<div data-ss-content><article data-key="a" style="height:600px;padding:48px 18px">' +
    'Old pier and rocks. <em>The green light</em> points back towards the village and the bay.</article>' +
    '<article data-key="b" style="height:600px;padding:48px 18px">A clear sky</article></div>';
  const stack = view.firstElementChild;
  fixture.append(view);
  const reader = Silsor.reader(view);
  const page = stack.firstElementChild;
  const first = page.firstChild;
  const range = (node, start, end) => {
    const value = new Range();
    value.setStart(node, start);
    value.setEnd(node, end);
    return value;
  };
  const wrap = range(first, 9, 12);
  wrap.setEnd(page.lastChild, page.lastChild.length);
  const a = {id: 'a', label: 'Review 1', range: range(first, 0, 3), text: 'Which pier?', variants: ['Wooden', '<East>']};
  const b = {id: 'b', label: 'Note 7', number: 7, range: range(first, 4, 8), text: 'Check the chart.'};
  const c = {id: 'c', label: 'Note 2', range: wrap, text: 'Check the light.'};
  const d = {id: 'd', label: 'Note 3', range: range(stack.lastChild.firstChild, 2, 7), text: 'Weather'};
  const get = selector => view.querySelector(selector);
  const tag = id => get('[data-ss-annotation="' + id + '"]');
  const button = name => get('[data-command="' + name + '"]');
  const box = el => el.getBoundingClientRect();
  const inside = el => {
    const outer = box(view), inner = box(el);
    return inner.width && inner.left >= outer.left && inner.right <= outer.left + view.clientWidth + 1 &&
      inner.top >= outer.top && inner.bottom <= outer.top + view.clientHeight + 1;
  };
  const paint = async () => { await frame(); await frame(); };
  const events = [];
  view.addEventListener('ss-annotation', e => events.push(e.detail));
  const previous = document.documentElement.dataset.motion;
  document.documentElement.dataset.motion = 'reduced';
  const extent = [view.scrollWidth, view.scrollHeight].join();
  const notes = Silsor.annotations(view);
  const panel = get('.ss-annotation-panel');
  try {
    await check('Adjacent annotations separate and wrapped words keep native ranges', async () => {
      notes.set([a, b, c, d]);
      await paint();
      expect(Silsor.annotations(view) === notes && wrap.getClientRects().length > 1, 'Expected one layer on wrapped text');
      const tags = [tag('a'), tag('b'), tag('c')];
      expect(tags.every(inside) && tag('d').hidden, 'Visible tags did not follow their ranges');
      expect(box(tags[0]).bottom < box(tags[1]).top && box(tags[1]).bottom < box(tags[2]).top,
        'Adjacent labels overlapped');
      expect(extent === [view.scrollWidth, view.scrollHeight].join(), 'Adding notes changed the page extent');
      const path = get('.ss-annotation-layer > svg > path');
      const point = path.getPointAtLength(0);
      expect(Math.abs(point.x + box(view).left - box(a.range).right) < 1, 'Connector missed the original text');
    });
    await check('Original, previous and next compare plain text without changing the page', () => {
      const before = page.innerHTML;
      tag('a').click();
      const quote = get('.ss-annotation-quote');
      expect(document.activeElement === panel && !panel.getAnimations().length && inside(panel),
        'Opening lost focus, animated in reduced motion or escaped the reader');
      button('prev').click();
      expect(quote.textContent === '<East>' && !quote.querySelector('east'), 'Previous did not wrap to a literal variant');
      button('original').click();
      expect(quote.textContent === 'Old' && button('original').getAttribute('aria-pressed') === 'true',
        'Original lost the range text');
      button('next').click();
      expect(quote.textContent === 'Wooden' && page.innerHTML === before && first === page.firstChild,
        'Comparison changed content or lost the variant');
      button('next').focus({preventScroll: true});
      const escape = new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true});
      document.activeElement.dispatchEvent(escape);
      expect(escape.defaultPrevented && panel.hidden && document.activeElement === tag('a') &&
        events.map(e => e.action).join() === 'open,close', 'Escape failed to dismiss one panel and return focus');
    });
    await check('An interrupted exit and changing variant heights keep the new review usable', async () => {
      delete document.documentElement.dataset.motion;
      try {
        const long = 'The timber pier beyond the steps where we tied up the boat and watched the light.';
        notes.set([{...a, variants: ['Wooden', long]}, b, c, d]);
        notes.open('b');
        await paint();
        notes.close();
        expect(panel.inert && tag('b').getAttribute('aria-expanded') === 'false', 'Closing left the old panel active');
        notes.open('a');
        await settle(panel);
        const short = box(get('.ss-annotation-quote')).height;
        button('next').click();
        await settle(panel);
        await paint();
        expect(!panel.hidden && !panel.inert && tag('a').getAttribute('aria-expanded') === 'true',
          'A stale exit hid the new panel');
        expect(inside(panel) && box(get('.ss-annotation-quote')).height > short && inside(button('done')),
          'The longer variant did not fit or hid the action');
        fixture.querySelector('button').focus({preventScroll: true});
        expect(panel.inert && document.activeElement === fixture.querySelector('button'),
          'An outside focus change came back to the old tag');
        await settle(panel);
      } finally {
        document.documentElement.dataset.motion = 'reduced';
        notes.close();
        notes.set([a, b, c, d]);
      }
    });
    await check('A pending note opens on arrival and follows scrolling, zoom and text reflow', async () => {
      notes.open('d');
      expect(panel.hidden, 'A detached panel opened before its range was visible');
      reader.go('b');
      await paint();
      expect(!panel.hidden && inside(panel) && tag('d').getAttribute('aria-expanded') === 'true',
        'The offscreen note did not open on arrival');
      reader.zoom(1.25);
      await paint();
      stack.lastChild.style.paddingTop = '132px';
      await paint();
      const line = box(d.range), marker = box(tag('d'));
      expect(Math.abs(marker.top + marker.height / 2 - line.top - line.height / 2) < 1 && inside(panel),
        'The marker drifted after reflow');
      view.scrollTop -= 130;
      await paint();
      expect(inside(panel) && box(panel).bottom <= box(tag('d')).top, 'The note failed to flip above its tag');
      notes.close();
      reader.zoom(1);
      reader.go('a');
    });
    await check('Compact markers keep actions in the reader and leave removal to the host', async () => {
      view.style.width = '246px';
      view.style.height = '214px';
      reader.fit();
      await paint();
      notes.open('a');
      expect(inside(panel) && inside(button('remove')) && inside(button('done')) && box(tag('a')).width <= 32,
        'A compact action or label was clipped');
      expect(tag('b').dataset.number === '7', 'Compact marker lost its host number');
      button('next').click();
      button('done').click();
      const done = events.at(-1);
      expect(done.action === 'done' && done.id === a.id && done.variant === 2 && panel.hidden && tag('a'),
        'Done changed the host list or lost the reviewed choice');
      notes.open('b');
      expect(get('.ss-annotation-options').hidden, 'A plain note exposed variant controls');
      button('remove').click();
      expect(events.at(-1).action === 'remove' && tag('b'), 'Remove should request a host update');
      notes.set([a, c, d]);
      expect(!tag('b') && document.activeElement === tag('c'), 'Removal lost the nearest focused neighbour');
      notes.destroy();
      expect(!get('.ss-annotations') && !CSS.highlights?.get('ss-annotation-review')?.has(a.range),
        'Disposal left an annotation layer or highlight');
    });
  } finally {
    notes.destroy();
    reader.destroy();
    view.remove();
    if (previous === undefined) delete document.documentElement.dataset.motion;
    else document.documentElement.dataset.motion = previous;
  }
};
