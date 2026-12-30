window.testReader = async ({check, expect, fixture, frame}) => {
  const view = document.createElement('div');
  view.className = 'ss-reader';
  view.style.cssText = 'height:120px;width:210px;--ss-page-width:240px';
  view.innerHTML = '<div data-ss-content>' +
    '<article data-key="a">Blue <em>tide</em></article>' +
    '<article data-key="b">Beach [1]</article>' +
    '<article data-key="c">Blue tide</article></div>';
  const stack = view.firstElementChild;
  for (const page of stack.children) page.style.height = '180px';
  fixture.append(view);
  const preference = document.documentElement.dataset.motion;
  document.documentElement.dataset.motion = 'reduced';
  let results;
  view.addEventListener('ss-results', e => { results = e.detail; });
  const reader = Silsor.reader(view);
  try {
    await check('A new zoom interrupts the last destination without moving the caret', async () => {
      if (preference === undefined) delete document.documentElement.dataset.motion;
      else document.documentElement.dataset.motion = preference;
      const selection = getSelection();
      const text = stack.querySelector('em').firstChild;
      selection.collapse(text, 2);
      try {
        reader.zoom(2);
        await frame();
        await frame();
        reader.zoom(1.25);
        for (let n = 0; n < 80 && reader.scale !== 1.25; n++) await frame();
        expect(reader.scale === 1.25 && selection.anchorNode === text && selection.anchorOffset === 2,
          'A cancelled destination or selection change survived');
      } finally {
        selection.removeAllRanges();
        document.documentElement.dataset.motion = 'reduced';
        reader.zoom(1);
      }
    });
    await check('Quick zoom steps accumulate before the first motion finishes', async () => {
      if (preference === undefined) delete document.documentElement.dataset.motion;
      else document.documentElement.dataset.motion = preference;
      try {
        reader.zoom(1.25);
        reader.zoom(reader.targetScale + .25);
        expect(reader.targetScale === 1.5, 'The second step lost its starting point');
        for (let n = 0; n < 80 && reader.scale !== 1.5; n++) await frame();
        expect(reader.scale === 1.5, 'Zoom stopped short');
      } finally {
        document.documentElement.dataset.motion = 'reduced';
        reader.zoom(1);
      }
    });
    await check('Zoom holds a reading point and refresh follows a reordered page', () => {
      reader.go('b');
      const saved = reader.snapshot();
      reader.zoom(1.5);
      const zoomed = reader.snapshot();
      expect(zoomed.key === 'b' && zoomed.scale === 1.5 && Math.abs(zoomed.x - saved.x) < 1,
        'Zoom lost the centre of the page');
      stack.append(stack.children[1]);
      reader.refresh();
      expect(reader.current === 'b' && Math.abs(reader.snapshot().y - zoomed.y) < 1, 'Reorder lost the reading point');
      reader.fit();
      expect(!view.scrollLeft && view.scrollWidth <= view.clientWidth + 1, 'Fit left horizontal overflow');
    });
    await check('An outline reveals a range without changing zoom or opening Find', () => {
      reader.zoom(1.25);
      const range = document.createRange();
      range.selectNodeContents(stack.querySelector('em'));
      expect(reader.reveal(range) && reader.current === 'a', 'Range was not reached');
      expect(reader.scale === 1.25 && !results?.count, 'Range navigation changed zoom or started Find');
      range.selectNodeContents(fixture);
      expect(!reader.reveal(range), 'An unrelated range moved the reader');
    });
    await check('Find visits inline phrases and restores the original zoom, focus and scroll', async () => {
      reader.zoom(1);
      reader.go('b');
      const focus = fixture.querySelector('button[aria-controls="options"]') || fixture.querySelector('button');
      focus.focus({preventScroll: true});
      const saved = reader.snapshot();
      const markup = stack.innerHTML;
      reader.find('blue tide');
      expect(results.index === 1 && results.count === 2 && reader.current === 'a', 'Missing phrase across inline markup');
      reader.step(-1);
      expect(results.index === 2 && reader.current === 'c', 'Backward wrap missed the final match');
      reader.step(1);
      expect(results.index === 1 && reader.current === 'a', 'Forward wrap missed the first match');
      reader.find('[1]');
      expect(results.count === 1 && reader.current === 'b', 'Search should treat punctuation literally');
      reader.zoom(1.8);
      reader.find('');
      await frame();
      const restored = reader.snapshot();
      expect(!results.count && restored.key === saved.key && restored.scale === saved.scale &&
        Math.abs(restored.y - saved.y) < 1, 'Find lost the initial reading position');
      expect(document.activeElement === focus && stack.innerHTML === markup, 'Find changed focus or content');
    });
  } finally {
    reader.destroy();
    view.remove();
    if (preference === undefined) delete document.documentElement.dataset.motion;
    else document.documentElement.dataset.motion = preference;
  }
};
