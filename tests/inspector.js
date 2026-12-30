window.testInspector = async ({check, expect, fixture, frame, settle}) => {
  const panel = document.createElement('div');
  panel.className = 'ss-panel';
  panel.setAttribute('data-ss-open', '');
  panel.innerHTML = '<div class="ss-inspector">' +
    '<section data-ss-view="text"><input aria-label="Text" data-ss-field="name"></section>' +
    '<section data-ss-view="picture" hidden><button type="button">Reset</button>' +
    '<input aria-label="Image" data-ss-field="name"><details data-ss-disclosure="size">' +
    '<summary>Size</summary>Height</details></section></div>';
  fixture.append(panel);
  const root = panel.firstElementChild, [text, image] = root.querySelectorAll('input');
  const control = Silsor.inspector(root);
  try {
    await check('An inspector keeps the selected object and disclosures through an interruption', async () => {
      const width = panel.offsetWidth;
      control.show('picture', 'a');
      root.querySelector('details').open = true;
      const state = control.snapshot();
      control.show('text', 'b');
      await frame();
      control.show('picture', 'c');
      await settle(root);
      expect(control.current === 'picture' && control.key === 'c' && width === panel.offsetWidth,
        'Selection or panel width changed');
      expect(root.firstElementChild.hidden && root.querySelector('details').open, 'Lost the active disclosure');
      control.restore({size: false});
      expect(!root.querySelector('details').open, 'Could not close the disclosure');
      control.restore(state);
      expect(control.snapshot().size, 'Could not restore a saved disclosure');
    });
    await check('Inspector transfers focus only from departing fields', async () => {
      image.focus({preventScroll: true});
      control.show('text', 'b');
      expect(document.activeElement === text, 'Missing corresponding field');
      const outside = fixture.querySelector('button');
      outside.focus({preventScroll: true});
      control.show('picture', 'x');
      control.show('picture', 'y');
      await settle(root);
      expect(document.activeElement === outside && control.key === 'y', 'Inspector stole focus or lost an update');
      expect(!control.show('missing') && control.current === 'picture', 'An unknown type hid the tools');
    });
  } finally { control.destroy(); panel.remove(); }
};
