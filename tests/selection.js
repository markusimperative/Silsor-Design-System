window.testSelection = async ({check, expect, fixture, frame, settle}) => {
  const list = document.createElement('div');
  list.className = 'ss-collection';
  for (const key of ['a','b','c','d','e']) {
    const row = list.appendChild(document.createElement('div'));
    row.dataset.key = key;
    row.innerHTML = '<button type="button" data-ss-item>' + key + '</button>' +
      '<button type="button" data-ss-grip>Move ' + key + '</button>';
  }
  fixture.append(list);
  const control = Silsor.selection(list);
  const [a,b,c,d] = list.querySelectorAll('[data-ss-item]');
  const click = (button, props) => button.dispatchEvent(new MouseEvent('click', {bubbles:true, ...props}));
  const key = (button, name, props) => button.dispatchEvent(new KeyboardEvent('keydown', {
    key:name, bubbles:true, cancelable:true, ...props
  }));
  const commits = [];
  list.addEventListener('ss-reorder', event => commits.push(event.detail));

  await check('Range selection stays anchored and Escape restores a touch selection', () => {
    b.click();
    click(d, {shiftKey:true});
    expect(control.keys.join('') === 'bcd', 'Shift should select a range from B');
    click(c, {ctrlKey:true});
    expect(control.keys.join('') === 'bd', 'Toggle should preserve neighbours');
    control.picking = true;
    a.click();
    expect(control.keys.join('') === 'abd', 'Tap should add one item');
    key(a,'Escape');
    expect(!control.picking && control.keys.join('') === 'bd', 'Escape failed to undo selection changes');
  });

  await check('One keyboard move preserves group order and focus', async () => {
    b.focus({preventScroll:true});
    key(b,'ArrowDown',{altKey:true});
    await settle(list);
    expect(commits.length === 1 && commits[0].order.join('') === 'acebd', 'Expected one block move');
    expect(control.keys.join('') === 'bd' && document.activeElement === b, 'Focus or selection was lost');
    expect(!control.move(1) && commits.length === 1, 'A boundary should not emit another reorder');
  });

  await check('A cancelled reorder never commits a preview', async () => {
    const grip = a.nextElementSibling;
    const pointer = (type,y) => grip.dispatchEvent(new PointerEvent(type, {
      bubbles:true, cancelable:true, isPrimary:true, pointerId:41,
      pointerType:'touch', clientX:grip.getBoundingClientRect().left + 5, clientY:y
    }));
    grip.setPointerCapture = () => {};
    try {
      const start = grip.getBoundingClientRect().top + 8;
      pointer('pointerdown', start);
      pointer('pointermove', start + 40);
      expect(list.hasAttribute('data-ss-preview'), 'Missing insertion marker');
      key(grip,'Escape');
      pointer('pointerup', start + 40);
      await frame();
      expect(!list.hasAttribute('data-ss-preview') && commits.length === 1, 'A cancelled drag changed order');
      expect(control.keys.join('') === 'bd', 'A cancelled drag changed selection');
    } finally { delete grip.setPointerCapture; }
  });
  await check('Filtered moves keep hidden slots and survive an empty result', async () => {
    const filter = hidden => {
      Silsor.reflow(list, () => {
        for (const row of list.querySelectorAll(':scope > [data-key]')) {
          row.hidden = hidden.includes(row.dataset.key);
        }
      });
      control.refresh();
    };
    const order = () => [...list.querySelectorAll(':scope > [data-key]')].map(row => row.dataset.key).join('');
    control.select('a');
    a.focus({preventScroll:true});
    filter('cb');
    expect(control.move(1) && order() === 'ecabd', 'Moving A should skip hidden C and B');
    expect(commits.at(-1).order.join('') === order(), 'Event omitted hidden keys');
    expect(document.activeElement === a, 'Filtered move lost keyboard focus');
    filter('abcde');
    expect(!control.keys.length && control.key === undefined && !control.move(1), 'Empty selection remained active');
    filter('');
    await settle(list);
    expect(order() === 'ecabd' && control.key === 'a', 'Clearing the filter lost order or selection');
  });
  control.destroy();
  list.remove();
};
