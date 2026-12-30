window.testSurfaces = async ({check, expect, fixture, frame, settle}) => {
  const ui = window.Silsor;
  const box = document.createElement('div');
  box.innerHTML = `
    <button type="button" data-ss-toggle aria-controls="reading-tools" aria-expanded="false">Reading tools</button>
    <div id="reading-tools" class="ss-popover" role="dialog" aria-label="Reading tools" hidden>
      <div class="ss-stack">
        <section data-ss-view="home"><button type="button" data-ss-next="size">Size</button></section>
        <section data-ss-view="size" hidden>
          <button type="button" data-ss-back>Back</button>
          <p>Choose the size of your paper.</p>
        </section>
      </div>
    </div>
    <button type="button" class="preview"><span style="display:inline-block">Preview</span></button>
    <dialog class="ss-modal" aria-label="Preview">
      <button type="button" data-ss-close autofocus>Done</button>
      <div data-ss-destination style="height:100px">Preview</div>
    </dialog>`;
  fixture.append(box);
  ui.mountPanels(box);
  const stack = ui.stack(box.querySelector('.ss-stack'));
  const opener = box.querySelector('[data-ss-toggle]');
  const forward = box.querySelector('[data-ss-next]');
  const back = box.querySelector('[data-ss-back]');
  const overlay = box.querySelector('.ss-popover');
  const dialog = box.querySelector('dialog');
  const modal = ui.modal(dialog);
  const trigger = box.querySelector('.preview');
  const origin = trigger.firstElementChild;
  const escape = el => el.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key: 'Escape'}));

  await check('Escape goes back one menu level before dismissing the popover', async () => {
    opener.click();
    forward.click();
    expect(stack.current === 'size' && document.activeElement === back, 'Submenu focus lost');
    escape(back);
    expect(stack.current === 'home' && document.activeElement === forward && !overlay.inert, 'Back closed its parent');
    escape(forward);
    await settle(overlay);
    expect(overlay.hidden && document.activeElement === opener, 'Popover failed to return focus');
  });

  await check('Reopening a closing preview keeps one modal and returns focus on dismissal', async () => {
    trigger.focus({preventScroll: true});
    modal.open(trigger, origin);
    await frame();
    modal.close();
    modal.open(trigger, origin);
    await settle(dialog);
    expect(modal.opened && dialog.matches(':modal') && !dialog.inert, 'Unexpected close during reversal');
    expect(dialog.contains(document.activeElement), 'Preview did not receive focus');
    escape(dialog.querySelector('button'));
    await settle(dialog);
    expect(!dialog.open && !origin.hasAttribute('data-ss-origin') && document.activeElement === trigger,
      'Dismissal left the preview open or its source hidden');
  });

  await check('Reduced motion changes menu and modal state immediately', () => {
    const root = document.documentElement;
    const saved = root.dataset.motion;
    root.dataset.motion = 'reduced';
    try {
      stack.go('size', {focus: false});
      expect(!back.parentNode.hidden && forward.parentNode.hidden, 'Reduced menu waited for a transition');
      stack.reset();
      modal.open(trigger, origin);
      expect(dialog.open, 'Preview did not open');
      modal.close();
      expect(!dialog.open && document.activeElement === trigger, 'Reduced preview waited for a transition');
    } finally {
      if (saved === undefined) delete root.dataset.motion;
      else root.dataset.motion = saved;
    }
  });

  modal.destroy();
  stack.destroy();
  box.remove();
};
