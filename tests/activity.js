window.testActivity = async ({check, expect, fixture, settle}) => {
  const status = document.createElement('span');
  status.className = 'ss-activity';
  status.textContent = 'Ready';
  fixture.append(status);
  const control = Silsor.activity(status);
  const preference = document.documentElement.dataset.motion;
  try {
    await check('Activity updates one live label and keeps the final result after rapid changes', async () => {
      const width = status.firstElementChild.offsetWidth;
      const before = document.activeElement;
      control.set('processing');
      control.set('loading', 'Loading a page');
      control.set('error', 'Try again');
      control.set('complete', 'Done');
      await settle(status);
      expect(status.getAttribute('role') === 'status' && status.textContent === 'Done', 'Unclear live status');
      expect(!control.set('unknown') && !control.set('complete', 'Done'), 'Unexpected update');
      expect(status.firstElementChild.offsetWidth === width && document.activeElement === before, 'Status moved focus or marker');
    });
    await check('Reduced motion stops activity without hiding the state', async () => {
      control.set('processing');
      document.documentElement.dataset.motion = 'reduced';
      control.set('loading');
      await settle(status);
      expect(!status.getAnimations({subtree: true}).length && status.textContent === 'Loading', 'Pending motion or missing label');
      control.set('idle');
    });
  } finally {
    if (preference === undefined) delete document.documentElement.dataset.motion;
    else document.documentElement.dataset.motion = preference;
    control.destroy();
    status.remove();
  }
};
