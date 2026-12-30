// The page runs against the same scripts and styles used by the catalogue.
window.addEventListener('DOMContentLoaded', async () => {
  const ui = window.Silsor;
  const get = selector => document.querySelector(selector);
  const fixture = get('#fixture');
  const results = get('#results');
  let failed = 0;

  async function check(name, run) {
    const row = document.createElement('li');
    const label = document.createElement('strong');
    row.append(label, name);
    try {
      await run();
      row.dataset.result = 'pass';
      label.textContent = 'PASS';
    } catch (error) {
      failed++;
      row.dataset.result = 'fail';
      label.textContent = 'FAIL';
      const reason = document.createElement('small');
      reason.textContent = error.message;
      row.append(reason);
    }
    results.append(row);
  }

  function expect(condition, message) {
    if (!condition) throw new Error(message);
  }

  function press(key) {
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
  }

  function geometry(element) {
    const {x, y, width, height} = element.getBoundingClientRect();
    return [x, y, width, height].join(',');
  }

  const animations = element => element.getAnimations({subtree: true});
  const settle = element => Promise.allSettled(animations(element).map(a => a.finished));
  const size = get('#size');
  const tabs = get('[role="tablist"]');
  const panel = get('#tools');
  const toggle = get('[aria-controls="tools"]');
  const options = get('#options');
  const trigger = get('[aria-controls="options"]');
  const items = get('#items');
  const order = () => [...items.querySelectorAll('[data-key]')].map(el => el.dataset.key).join('');

  await check('A click commits once and preserves the control size', () => {
    ui.mountSegments(fixture);
    const before = geometry(size);
    const changes = [];
    size.addEventListener('ss-change', event => changes.push(event.detail.index));
    size.lastElementChild.click();
    expect(changes.join() === '2', 'Expected one change to Large');
    expect(size.lastElementChild.getAttribute('aria-pressed') === 'true', 'Large was not pressed');
    expect(geometry(size) === before && size.offsetHeight === 38, 'The control changed dimensions');
    press('ArrowLeft');
    expect(document.activeElement === size.firstElementChild, 'The arrow should skip disabled Medium');
  });

  await check('Tabs keep one tab stop and expose the selected panel', () => {
    const first = get('#pages-tab'), last = get('#outline-tab');
    first.focus();
    press('End');
    expect(document.activeElement === last && first.tabIndex === -1 && last.tabIndex === 0, 'Incorrect tab focus');
    expect(last.getAttribute('aria-selected') === 'true' && get('#pages').hidden && !get('#outline').hidden,
      'The selected tab and visible panel differ');
    press('Home');
    expect(document.activeElement === first && get('#outline').hidden && !get('#pages').hidden, 'Home did not return to Pages');
  });

  await check('Reopening a panel interrupts its exit and leaves the workspace still', async () => {
    ui.mountPanels(fixture);
    const before = geometry(tabs);
    toggle.click();
    await settle(panel);
    expect(panel.offsetWidth === 200, 'Expected a 200 px panel');
    toggle.click();
    expect(panel.inert && toggle.getAttribute('aria-expanded') === 'false', 'Panel remained interactive on exit');
    toggle.click();
    await settle(panel);
    expect(!panel.hidden && !panel.inert && toggle.getAttribute('aria-expanded') === 'true', 'A stale exit closed the panel');
    expect(geometry(tabs) === before, 'The reserved panel slot shifted the workspace');
    panel.querySelector('button').focus();
    press('Escape');
    await settle(panel);
    expect(panel.hidden && document.activeElement === toggle, 'Escape should return focus to Tools');
  });

  await check('Escape closes the popover and returns focus to its trigger', async () => {
    const before = geometry(trigger);
    trigger.click();
    expect(options.contains(document.activeElement) && trigger.getAttribute('aria-haspopup') === 'dialog', 'Missing dialog focus or role');
    press('Escape');
    await settle(options);
    expect(options.hidden && options.inert && trigger.getAttribute('aria-expanded') === 'false', 'Popover still open');
    expect(document.activeElement === trigger && geometry(trigger) === before, 'Trigger lost focus or moved');
  });

  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  function pointer(target, event, x, type = 'mouse') {
    target.dispatchEvent(new PointerEvent(event, {
      bubbles: true, cancelable: true, isPrimary: true, pointerId: 31,
      pointerType: type, clientX: x, clientY: target.getBoundingClientRect().top + 8
    }));
  }

  await check('Escape cancels a drag before closing its parent menu', async () => {
    trigger.click();
    await settle(options);
    const group = get('#nested'), thumb = group.firstElementChild;
    thumb.focus();
    // A scripted pointer has no browser capture. Deliver its moves to the same button.
    thumb.setPointerCapture = () => {};
    try {
      const start = thumb.getBoundingClientRect().left + 14;
      pointer(thumb, 'pointerdown', start);
      pointer(thumb, 'pointermove', start + thumb.offsetWidth);
      expect(group.hasAttribute('data-ss-dragging'), 'Drag never started');
      press('Escape');
      pointer(thumb, 'pointerup', start + thumb.offsetWidth);
      expect(!group.hasAttribute('data-ss-dragging') && thumb.getAttribute('aria-pressed') === 'true',
        'The preview committed on cancellation');
      expect(!options.inert && options.contains(document.activeElement), 'First Escape dismissed the menu');
      press('Escape');
      await settle(options);
      expect(options.hidden && document.activeElement === trigger, 'Second Escape failed to return focus');
    } finally {
      delete thumb.setPointerCapture;
      if (!options.inert && !options.hidden) trigger.click();
      await settle(options);
    }
  });

  for (const disabled of [false, true]) {
    const name = disabled ? 'Filtering skips disabled neighbours' : 'Filtering keeps focus on a visible neighbour';
    await check(name, async () => {
      const [a, b, c] = items.children;
      c.disabled = disabled;
      b.focus();
      ui.reflow(items, () => { b.hidden = true; });
      await frame();
      const landed = document.activeElement;
      b.hidden = c.disabled = false;
      await settle(items);
      expect(landed === (disabled ? a : c), 'Focus fell outside the available controls');
    });
  }

  await check('Interrupted deletion and duplication keep focus and clear temporary elements', async () => {
    const [a, b, c] = items.children;
    b.focus();
    ui.reflow(items, () => b.remove());
    expect(document.activeElement === c, 'Focus did not advance to the next item');
    const copy = a.cloneNode(true);
    copy.dataset.key = 'd';
    ui.reflow(items, () => a.after(copy), {from: 'a', copy: 'd'});
    expect(order() === 'adc', 'Duplicate has the wrong position');
    ui.reflow(items, () => items.prepend(c));
    await settle(items);
    expect(order() === 'cad' && document.activeElement === c, 'An interruption changed order or focus');
    expect(items.children.length === 3 && !animations(items).length, 'An exit or division remained active');
  });

  await check('A reversing highlight lands on the measured label', async () => {
    const [first, last] = tabs.children;
    expect(last.offsetWidth > first.offsetWidth, 'Expected unequal label widths');
    async function land(button) {
      button.click();
      for (let i = 0; i < 80 && tabs.hasAttribute('data-ss-sliding'); i++) await frame();
      const thumb = getComputedStyle(tabs, '::before');
      expect(Math.abs(parseFloat(thumb.width) - button.getBoundingClientRect().width) < .5,
        'Thumb did not match the label');
    }
    await land(last);
    first.click();
    await frame();
    await frame();
    await land(last);
    await land(first);
  });

  await check('Adaptive height stops at its limit and restores without shifting tabs', async () => {
    async function resize() {
      await frame();
      await frame();
      await settle(panel);
    }
    const before = geometry(tabs);
    toggle.click();
    await resize();
    const height = panel.offsetHeight;
    get('#more').hidden = false;
    await resize();
    expect(panel.offsetHeight === 105 && panel.scrollHeight > 105, 'Content should scroll at the height limit');
    get('#more').hidden = true;
    await resize();
    expect(Math.abs(panel.offsetHeight - height) < 1 && geometry(tabs) === before, 'Height or workspace drifted');
    toggle.click();
    await settle(panel);
  });

  await check('A copy separates while its source label stays anchored', async () => {
    const deck = document.createElement('div');
    deck.className = 'ss-collection';
    deck.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr)';
    deck.innerHTML = '<div data-key="1"><span data-ss-cover>A</span><strong>Page one</strong></div>';
    fixture.append(deck);
    const source = deck.firstElementChild;
    const label = source.lastElementChild;
    const before = geometry(label);
    const copy = source.cloneNode(true);
    copy.dataset.key = '2';
    ui.reflow(deck, () => source.after(copy), {from: '1', copy: '2'});
    const move = copy.firstElementChild.getAnimations()[0];
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && deck.animate) {
      expect(move?.effect.getTiming().duration === 810, 'Expected 420 ms separation plus 390 ms travel');
      expect(!!deck.querySelector('.ss-division[inert]'), 'Missing shared surface');
      for (const animation of animations(deck)) animation.currentTime = 320;
      expect(geometry(label) === before, 'The label travelled with its cover');
    }
    await settle(deck);
    expect(deck.children.length === 2 && !animations(deck).length, 'Duplicate left temporary layers');
    deck.remove();
  });

  await check('Hybrid input ignores jitter and waits for release before changing controls', async () => {
    const input = ui.input;
    input.configure({mode: 'desktop'});
    pointer(trigger, 'pointerdown', 5, 'touch');
    input.configure({mode: 'auto'});
    await frame();
    expect(input.state.layout === 'desktop', 'Layout changed during a gesture');
    pointer(trigger, 'pointerup', 5, 'touch');
    await frame();
    expect(input.state.layout === 'touch', 'Touch layout missing');
    pointer(trigger, 'pointermove', 10);
    pointer(trigger, 'pointermove', 15);
    await frame();
    expect(input.state.layout === 'touch', 'Small mouse movement ended touch mode');
    const release = input.hold();
    pointer(trigger, 'pointermove', 50);
    await frame();
    expect(input.state.layout === 'touch', 'Selection hold changed layout');
    release();
    await frame();
    expect(input.state.layout === 'desktop', 'Deliberate mouse movement was ignored');
  });

  await check('Keyboard focus stays visible with a touch layout override', async () => {
    ui.input.configure({mode: 'touch', focus: 'subtle'});
    trigger.focus();
    press('Home');
    await frame();
    expect(ui.input.state.method === 'keyboard' && ui.input.state.layout === 'touch', 'Input and layout should be independent');
    if (!matchMedia('(forced-colors: active)').matches) {
      await settle(trigger);
      expect(getComputedStyle(trigger).boxShadow !== 'none', 'Missing underline');
    }
    ui.input.configure({mode: 'auto', focus: 'ring'});
    expect(getComputedStyle(trigger).outlineStyle !== 'none', 'Missing keyboard outline');
  });

  await check('Reduced motion applies the final state immediately', () => {
    document.documentElement.dataset.motion = 'reduced';
    size.lastElementChild.click();
    expect(size.style.getPropertyValue('--ss-position') === '2', 'Indicator is still moving');
    toggle.click();
    expect(!panel.hidden && !animations(panel).length, 'Panel entrance animated');
    toggle.click();
    expect(panel.hidden && !animations(panel).length, 'Panel waited for an exit');
    const last = items.lastElementChild;
    ui.reflow(items, () => items.prepend(last));
    expect(items.firstElementChild === last && !animations(items).length, 'Reorder animated or did not commit');
  });

  delete document.documentElement.dataset.motion;
  for (const name of ['Frame','Surfaces','Selection','Reader','Inspector','TextAnchor','Annotations','Outline','Activity']) {
    const run = window['test' + name];
    try {
      if (!run) throw new Error('Missing test script');
      await run({check, expect, fixture, frame, settle});
    } catch (error) {
      await check(name + ' checks loaded', () => { throw error; });
    }
  }
  fixture.remove();
  get('#status').textContent = (results.children.length - failed) + ' of ' + results.children.length + ' passed';
  document.body.dataset.result = failed ? 'fail' : 'pass';
});
