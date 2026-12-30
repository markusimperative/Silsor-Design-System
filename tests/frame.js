window.testFrame = async ({check, expect, fixture, frame, settle}) => {
  const ui = window.Silsor;
  // Exercise both container breakpoints even in a small test window.
  const root = document.createElement('div');
  root.className = 'ss-frame';
  root.style.cssText = 'position:fixed;inset:0 auto auto 0;width:1120px;height:370px;opacity:0;pointer-events:none';
  root.innerHTML = `
    <div class="ss-appbar"><button type="button" data-ss-compact-toggle>Compact</button></div>
    <div class="ss-ribbon">
      <div class="ss-segmented" data-ss-tools role="group" aria-label="Tools">
        <button type="button" aria-controls="test-text" aria-pressed="true">Text</button>
        <button type="button" aria-controls="test-layout" aria-pressed="false">Layout</button>
        <button type="button" aria-controls="test-view" aria-pressed="false">View</button>
      </div>
      <div class="ss-toolstage">
        <div class="ss-toolset" id="test-text"><button type="button">Style</button></div>
        <div class="ss-toolset" id="test-layout" hidden><button type="button">Choose margins</button></div>
        <div class="ss-toolset" id="test-view" hidden><button type="button">Zoom</button></div>
      </div>
      <div class="ss-persistent">
        <button type="button" data-ss-toggle aria-controls="test-pages" aria-expanded="true">Pages</button>
        <button type="button" data-ss-toggle aria-controls="test-edit" aria-expanded="true">Edit</button>
      </div>
    </div>
    <div class="ss-frame-body">
      <aside class="ss-panel" id="test-pages">Pages</aside>
      <div class="ss-stage" tabindex="0">Document</div>
      <aside class="ss-panel" id="test-edit" data-side="right"><button type="button">Edit image</button></aside>
    </div>
    <div class="ss-status"><div class="ss-island">Page one</div><div class="ss-island">100%</div></div>`;
  fixture.append(root);
  const controller = ui.frame(root);
  const find = name => root.querySelector(name);
  const tools = find('[data-ss-tools]');
  const ribbon = find('.ss-ribbon');
  const controls = find('.ss-persistent');
  const [pages, edit] = controls.children;
  const stage = find('.ss-stage');
  const geometry = () => [ribbon, controls, stage].map(el => {
    const {x, y, width, height} = el.getBoundingClientRect();
    return [x, y, width, height].join(',');
  }).join('/');
  function key(target, key, flags = {}) {
    return target.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...flags}));
  }

  try {
    await check('Rapid ribbon changes keep the frame and panel controls stationary', async () => {
      const before = geometry();
      const first = tools.firstElementChild;
      first.focus({preventScroll: true});
      key(first, 'ArrowRight');
      expect(controller.index === 1 && document.activeElement === tools.children[1], 'Arrow key failed to move focus');
      await frame();
      expect(geometry() === before && find('#test-text').inert, 'Frame moved or departing tools still accept focus');
      controller.select(2);
      controller.select(0);
      controller.select(1);
      await settle(ribbon);
      expect(controller.index === 1 && geometry() === before, 'Final tool change moved the workspace');
      expect(find('#test-text').hidden && find('#test-view').hidden && !find('#test-layout').inert &&
        !find('#test-layout').hidden, 'A stale exit hid the active tools');
    });

    await check('Ctrl+F1 changes ribbon height once and keeps the selected group', async () => {
      const control = find('[data-ss-compact-toggle]');
      const target = find('#test-layout button');
      target.focus({preventScroll: true});
      expect(!key(target, 'F1', {ctrlKey: true}), 'Shortcut did not consume the event');
      key(target, 'F1', {ctrlKey: true, repeat: true});
      await settle(ribbon);
      expect(controller.compact && ribbon.offsetHeight === 52 && control.getAttribute('aria-pressed') === 'true',
        'Held shortcut changed the compact state twice');
      expect(document.activeElement === target && controller.index === 1, 'Selection or focus changed');
      control.click();
      await settle(ribbon);
      expect(!controller.compact && ribbon.offsetHeight === 76, 'Full height was not restored');
    });

    await check('Narrow panels share one overlay and dismiss from the keyboard or stage', async () => {
      expect(!controller.overlay && !find('#test-pages').inert && !find('#test-edit').inert, 'Wide panels should coexist');
      root.style.width = '390px';
      for (let i = 0; i < 10 && !controller.overlay; i++) await frame();
      await settle(root);
      expect(controller.overlay && find('#test-pages').hidden && find('#test-edit').hidden,
        'Narrow layout did not free the stage');
      const before = geometry();
      pages.click();
      edit.click();
      expect(find('#test-pages').inert && !find('#test-edit').inert, 'Two overlays remained interactive');
      const action = find('#test-edit button');
      action.focus({preventScroll: true});
      key(action, 'Escape');
      expect(document.activeElement === edit && find('#test-edit').inert, 'Escape failed to return focus');
      pages.click();
      stage.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
      stage.dispatchEvent(new PointerEvent('pointerup', {bubbles: true}));
      await settle(root);
      expect(find('#test-pages').hidden && find('#test-edit').hidden && geometry() === before,
        'Dismissal moved the stage or left an overlay visible');
    });
  } finally {
    controller.destroy();
    ui.segmented(tools).destroy();
    root.remove();
  }
};
