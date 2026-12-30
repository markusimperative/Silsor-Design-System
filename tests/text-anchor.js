window.testTextAnchor = async ({check, expect, fixture, frame}) => {
  const viewport = document.createElement('div');
  viewport.className = 'ss-reader';
  viewport.style.cssText = 'position:relative;width:230px;height:128px;border:3px solid;--ss-page-width:195px';
  viewport.innerHTML = '<div data-ss-content><article data-key="shore" style="font:16px/24px serif">' +
    '<h2 style="margin:0;font:28px/36px serif">Shore</h2>' +
    '<p style="margin:0">Soft <em>light</em> falls between two little fishing boats.</p>' +
    '<p style="margin:0">At sea the lights flicker.</p></article></div>';
  fixture.append(viewport);
  const root = viewport.firstElementChild;
  const [title, body, last] = root.firstElementChild.children;
  const selection = getSelection();
  const reader = Silsor.reader(viewport);
  let detail;
  viewport.addEventListener('ss-text-anchor', e => { detail = e.detail; });
  const anchor = Silsor.textAnchor(root, {viewport});
  const marker = viewport.querySelector('.ss-text-caret');
  const near = (a, b) => Math.abs(a - b) < 1;
  const native = () => matchMedia('(forced-colors: active), (pointer: coarse)').matches || !document.hasFocus();
  function place(block, node, offset) {
    block.focus({preventScroll: true});
    selection.collapse(node, offset);
    anchor.refresh();
    return detail.caret;
  }
  try {
    await check('A backward selection follows wrapped text across paragraphs without including whole blocks', () => {
      const before = root.innerHTML;
      selection.setBaseAndExtent(last.firstChild, 6, body.firstChild, 1);
      anchor.refresh();
      expect(detail.range === anchor.range && !detail.caret && detail.rects.length >= 4, 'Missing text fragments');
      expect(detail.rects.at(-1).top > detail.rects[0].bottom && detail.rects.every(r => r.height <= 24),
        'Expected text on separate lines');
      expect(root.innerHTML === before && selection.anchorNode === last.firstChild && selection.focusOffset === 1,
        'Measurement changed the text or selection direction');
      expect(marker.hidden, 'A range selection displayed an insertion point');
    });

    for (const block of [title, body, last]) block.setAttribute('contenteditable', 'plaintext-only');
    await check('The insertion point follows the font, zoom and scroll at a line end', async () => {
      const small = place(body, body.firstChild, 2);
      const end = place(title, title.firstChild, title.firstChild.length);
      expect(end.height > small.height * 1.4 && near(end.left, anchor.range.getBoundingClientRect().left),
        'Caret size or line end was lost');
      reader.restore({...reader.snapshot(), scale: 1.5}, true);
      viewport.scrollLeft = 10;
      viewport.scrollTop = 12;
      await frame();
      await frame();
      const rect = anchor.range.getBoundingClientRect();
      expect(near(detail.caret.height, end.height * 1.5) && near(detail.caret.left, rect.left) &&
        near(detail.caret.top, rect.top), 'Stale caret after scrolling or zoom');
      if (!native()) {
        const drawn = marker.getBoundingClientRect();
        expect(near(drawn.top, rect.top) && near(drawn.left + drawn.width / 2, rect.left) &&
          near(drawn.height, rect.height), 'Caret did not align with the scaled text');
      }
      expect(selection.anchorNode === title.firstChild && selection.anchorOffset === title.firstChild.length,
        'Zoom changed the insertion point');
    });

    await check('Blank lines work with explicit breaks, plain newlines and an empty editing block', () => {
      last.innerHTML = 'A<br><br>B';
      const first = place(last, last.firstChild, 1);
      const blank = place(last, last, 2);
      expect(blank.top > first.bottom && blank.left < first.left, 'An explicit blank line was missed');
      last.textContent = 'A\n\nB';
      const newline = place(last, last.firstChild, 2);
      expect(near(newline.top, blank.top) && last.childNodes.length === 1, 'Plain newline moved or text split');
      last.textContent = 'A\n\n';
      const final = place(last, last.firstChild, last.firstChild.length);
      expect(near(final.top, blank.top), 'Missing the last visible blank line');
      last.textContent = '';
      last.style.textAlign = 'center';
      const empty = place(last, last, 0), box = last.getBoundingClientRect();
      expect(near(empty.left, box.left + box.width / 2) && empty.height > 0 && !last.childNodes.length,
        'Missing empty line or text was inserted to measure it');
    });

    await check('Composition and touch keep the native caret and teardown preserves keyboard selection', async () => {
      viewport.scrollTop = viewport.scrollLeft = 0;
      place(title, title.firstChild, 2);
      title.dispatchEvent(new CompositionEvent('compositionstart', {bubbles: true}));
      anchor.refresh();
      expect(marker.hidden && root.dataset.ssTextAnchor !== 'active', 'Custom caret covered composition');
      title.dispatchEvent(new CompositionEvent('compositionend', {bubbles: true}));
      await frame();
      expect(marker.hidden === native(), 'Caret did not follow input preferences after composition');
      const touch = type => title.dispatchEvent(new PointerEvent(type, {bubbles: true, pointerType: 'touch'}));
      touch('pointerdown');
      touch('pointerup');
      anchor.refresh();
      expect(marker.hidden && anchor.range.collapsed, 'Touch lost the native caret');
      selection.collapse(viewport, 0);
      expect(!anchor.range, 'A range outside the text root was retained');
      for (let n = 0; detail.range && n < 8; n++) await frame();
      expect(!detail.range && !detail.caret && !detail.rects.length, 'Previous selection survived leaving the root');
      place(title, title.firstChild, 1);
      anchor.destroy();
      expect(!marker.isConnected && !root.hasAttribute('data-ss-text-anchor') &&
        selection.anchorNode === title.firstChild && selection.anchorOffset === 1, 'Teardown disturbed editing');
    });
  } finally {
    selection.removeAllRanges();
    anchor.destroy();
    reader.destroy();
    viewport.remove();
  }
};
