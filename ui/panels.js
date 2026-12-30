// One button owns each surface. The trigger state is authoritative, even
// while the browser is still painting the last frames of a close.
(() => {
  const api = window.Silsor ||= {};
  const mounted = new WeakSet();
  const selector = 'button[type="button"][data-ss-toggle][aria-controls]';

  function fitContent(panel) {
    // Measure the natural height of the one inner wrapper. Its size stays
    // independent of the animated panel, even when the panel has to scroll.
    const body = panel.firstElementChild;
    if (!body || body.nextElementSibling) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!panel.offsetWidth) return;
      const css = getComputedStyle(panel);
      const inset = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom)
        + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth);
      const height = entry.borderBoxSize[0].blockSize + inset;
      const distance = Math.abs(height - panel.getBoundingClientRect().height);
      panel.style.setProperty('--ss-fit-time', Math.min(320, 220 + distance * .23) + 'ms');
      panel.style.setProperty('--ss-fit', height + 'px');
    });
    observer.observe(body, { box: 'border-box' });
  }

  function position(button, surface) {
    const gap = 8, edge = 10;
    const { top, bottom, right } = button.getBoundingClientRect();
    const clientWidth = Math.min(innerWidth, document.documentElement.clientWidth);
    const clientHeight = Math.min(innerHeight, document.documentElement.clientHeight);
    const below = clientHeight - bottom - gap - edge;
    const above = top - gap - edge;
    const flip = surface.scrollHeight + 2 > below && above > below;
    surface.toggleAttribute('data-above', flip);
    surface.style.maxHeight = Math.max(0, flip ? above : below) + 'px';
    const x = Math.min(right, clientWidth - edge) - surface.offsetWidth;
    surface.style.left = Math.max(edge, x) + 'px';
    surface.style.top = (flip ? top - gap - surface.offsetHeight : bottom + gap) + 'px';
  }

  function bind(button) {
    if (mounted.has(button)) return;
    const surface = document.getElementById(button.getAttribute('aria-controls'));
    if (!surface?.matches('.ss-panel, .ss-popover')) return;
    mounted.add(button);
    const floating = surface.classList.contains('ss-popover');
    const topLayer = floating && typeof surface.showPopover === 'function';
    let open = false, watching, revision = 0;

    if (floating) {
      button.setAttribute('aria-haspopup', 'dialog');
      if (!surface.hasAttribute('tabindex')) surface.tabIndex = -1;
      if (topLayer) surface.setAttribute('popover', 'manual');
    } else if (surface.hasAttribute('data-ss-adaptive')) fitContent(surface);

    function watch() {
      const events = new AbortController();
      const { signal } = events;
      const outside = event => {
        if (!surface.contains(event.target) && !button.contains(event.target)) setOpen(false);
      };
      document.addEventListener('pointerdown', outside, { capture: true, signal });
      document.addEventListener('focusin', outside, { signal });
      document.addEventListener('keydown', escape, { signal });
      function place() {
        const box = button.getBoundingClientRect();
        if (!button.isConnected || !surface.isConnected || !box.width ||
            box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth) {
          setOpen(false);
          return;
        }
        position(button, surface);
      }
      const size = new ResizeObserver(place);
      size.observe(button);
      size.observe(surface);
      signal.addEventListener('abort', () => size.disconnect());
      window.addEventListener('resize', place, { signal });
      document.addEventListener('scroll', place, { capture: true, passive: true, signal });
      return events;
    }

    function escape(event) {
      if (!open || event.defaultPrevented || event.isComposing || event.key !== 'Escape') return;
      // An open popover inside a panel gets the first chance to close.
      if (!floating && event.target.closest?.('.ss-popover[data-ss-open]')) return;
      event.preventDefault();
      setOpen(false, true);
    }

    async function setOpen(next, restore = false) {
      const turn = ++revision;
      open = next;
      button.setAttribute('aria-expanded', String(open));
      watching?.abort();
      if (open) {
        const reversing = !surface.hidden && surface.inert;
        surface.hidden = false;
        surface.inert = false;
        if (topLayer && !surface.matches(':popover-open')) surface.showPopover();
        if (floating) {
          position(button, surface);
          watching = watch();
        }
        // Establish the starting position only on entry. Reversals resume
        // from the live CSS transition without resetting the surface.
        if (!reversing) surface.getBoundingClientRect();
        surface.setAttribute('data-ss-open', '');
        if (floating) (surface.querySelector('[autofocus]') || surface).focus({ preventScroll: true });
        return;
      }
      if (restore) button.focus({ preventScroll: true });
      surface.inert = true;
      surface.removeAttribute('data-ss-open');
      const exits = surface.getAnimations().filter(a => ['opacity', 'translate'].includes(a.transitionProperty));
      if (exits.length) await Promise.allSettled(exits.map(a => a.finished));
      if (turn !== revision) return;
      if (topLayer && surface.matches(':popover-open')) surface.hidePopover();
      surface.hidden = true;
      if (surface.hasAttribute('data-ss-adaptive')) surface.style.removeProperty('--ss-fit');
    }

    button.addEventListener('click', () => setOpen(!open, open));
    if (!floating) {
      button.addEventListener('keydown', escape);
      surface.addEventListener('keydown', escape);
    }
    surface.addEventListener('click', event => {
      const target = event.target.closest('[data-ss-close]');
      if (target?.closest('.ss-panel, .ss-popover') === surface) setOpen(false, true);
    });
    setOpen(button.getAttribute('aria-expanded') === 'true');
  }

  api.mountPanels = (scope = document) => {
    if (scope.matches?.(selector)) bind(scope);
    scope.querySelectorAll(selector).forEach(bind);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => api.mountPanels(), { once: true });
  } else api.mountPanels();
})();
