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
  fixture.remove();
  get('#status').textContent = (results.children.length - failed) + ' of ' + results.children.length + ' passed';
  document.body.dataset.result = failed ? 'fail' : 'pass';
});
