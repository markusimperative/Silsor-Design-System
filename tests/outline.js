window.testOutline = async ({check, expect, fixture, frame, settle}) => {
  const panel = document.createElement('div');
  panel.className = 'ss-outline';
  panel.style.cssText = 'width:182px;height:228px';
  fixture.append(panel);
  const preference = document.documentElement.dataset.motion;
  const outline = Silsor.outline(panel);
  const sections = Array.from({length: 7}, (_, i) => ({
    id: 'h' + i, page: i + 1, kind: 'heading', label: 'Crossing ' + i,
    children: [{
      id: 's' + i, page: i + 1, kind: 'heading', label: 'Water levels',
      children: [
        {id: 'n' + i, page: i + 1, kind: 'note', label: 'Check the <gauge>'},
        {id: 'r' + i, page: i + 1, kind: 'review', label: 'Confirm height'}
      ]
    }]
  }));
  const row = id => panel.querySelector('[data-ss-id="' + id + '"]');
  const target = id => row(id).querySelector('.ss-outline-target');
  const toggle = id => row(id).querySelector('[aria-expanded]');
  const open = id => toggle(id).getAttribute('aria-expanded') === 'true';
  const marker = () => panel.querySelector('[aria-current="location"]')?.parentElement.dataset.ssId;
  const filter = kind => panel.querySelector('input[value="' + kind + '"]').click();
  const press = key => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true
  }));
  const visits = [];
  panel.addEventListener('ss-navigate', e => visits.push(e.detail.id));
  const view = panel.querySelector('.ss-outline-scroll');

  try {
    await check('Outline follows a nested location and reverses disclosure without navigating', async () => {
      outline.set(sections);
      outline.follow('n0');
      expect(marker() === 'n0' && open('h0') && open('s0') && !open('h1'), 'Unexpected open path');
      expect(!panel.querySelector('gauge') && target('n0').textContent.includes('<gauge>'), 'Label was parsed as markup');
      await frame();
      toggle('s0').click();
      expect(marker() === 's0' && target('n0').closest('[inert]'), 'Hidden note retained the marker or focus path');
      await frame();
      toggle('s0').click();
      toggle('h2').click();
      outline.follow('r1');
      await settle(panel);
      expect(open('h1') && !open('h0') && open('h2') && marker() === 'r1', 'A stale animation or follow replaced a manual choice');
      expect(!visits.length, 'Follow or disclosure triggered navigation');
      expect(!panel.getAnimations({subtree: true}).length, 'A disclosure or marker transition outlasted the branch');
    });

    await check('Outline filters promote matching descendants and emit one stable id on activation', () => {
      filter('heading');
      expect(!row('r1') && open('h1') && marker() === 's1', 'Missing heading context');
      filter('note');
      expect(!marker() && !row('h1') && !row('r1') && row('n1'), 'Notes included unrelated entries');
      filter('review');
      expect(marker() === 'r1' && !row('n1') && !row('h1'), 'Reviews lost the current location');
      target('r4').click();
      expect(visits.join() === 'r4' && marker() === 'r1', 'Activation committed before the reader responded');
      outline.follow('r4');
      filter('all');
      expect(marker() === 'r4' && open('h2') && visits.length === 1, 'Filtering or follow reissued the command');
    });

    await check('Arrows explore outline branches and focus survives reordered and removed entries', async () => {
      target('h3').focus({preventScroll: true});
      press('ArrowRight');
      press('ArrowRight');
      expect(document.activeElement === target('s3'), 'Right did not descend');
      press('ArrowLeft');
      expect(document.activeElement === target('h3'), 'Left did not ascend');
      press('ArrowLeft');
      press('ArrowDown');
      expect(document.activeElement === target('h4'), 'Down entered a closed branch');
      press('Home');
      expect(document.activeElement === target('h0'), 'Home missed the first entry');
      press('End');
      expect(document.activeElement === target('h6'), 'End missed the last entry');
      outline.set([sections[6], ...sections.slice(0, 6)]);
      expect(document.activeElement === target('h6') && marker() === 'r4', 'Reorder lost focus or the reading point');
      outline.set(sections.slice(0, 6));
      await frame();
      expect(document.activeElement === target('h0') && visits.length === 1, 'Focus missed the next surviving entry');
      outline.set([]);
      expect(document.activeElement === panel.querySelector(':checked') && panel.textContent.includes('No entries'),
        'Empty outline lost keyboard focus or its message');
    });

    await check('Outline reveals a hidden reading point locally and stops motion on preference change', async () => {
      panel.hidden = true;
      outline.set(sections);
      outline.follow('n6');
      panel.hidden = false;
      await frame();
      await frame();
      const bounds = view.getBoundingClientRect();
      expect(view.scrollTop > 0 && target('n6').getBoundingClientRect().bottom <= bounds.bottom + 1,
        'The open tab left the current note outside the list');
      target('n6').focus({preventScroll: true});
      outline.follow('h0');
      await frame();
      expect(document.activeElement === target('n6') && open('h6'), 'Follow hid keyboard focus');
      document.documentElement.dataset.motion = 'reduced';
      toggle('h6').click();
      expect(document.activeElement === toggle('h6') && !open('h6') && !panel.getAnimations({subtree: true}).length,
        'A hidden button kept focus or disclosure kept animating');
      expect(view.scrollWidth <= view.clientWidth, 'Labels overflowed the narrow panel');
    });
  } finally {
    outline.destroy();
    panel.remove();
    if (preference === undefined) delete document.documentElement.dataset.motion;
    else document.documentElement.dataset.motion = preference;
  }
};
