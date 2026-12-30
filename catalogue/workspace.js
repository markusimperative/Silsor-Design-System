// Host example. All text and illustrations belong to this fictional journal.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const frame = Silsor.frame(document.querySelector('.ss-frame'));
  const menu = Silsor.stack($('menu'));
  const proof = Silsor.modal($('proof'));
  const view = $('reading');
  const content = view.querySelector('[data-ss-content]');
  const list = $('order');
  const entries = [
    ['coast', 'The last light', 'A lighthouse above the sea at sunset',
      'We reached the headland just as the keeper lit the lamp. The water below was turning from green to ink.',
      'For a moment, the glass caught the last of the sun and the first of the flame.'],
    ['hills', 'Into the hills', 'A footpath across a sunlit valley',
      'A track led uphill through wet grass. At the bend we stopped to fill our bottles with spring water.',
      'From here the lighthouse looked small enough to slip into a pocket.'],
    ['shallows', 'The shallows', 'An egret beside a still lagoon',
      'Only the egret moved. Each time it lifted a foot, a thin thread of water joined its toes to the lagoon.',
      'We sat on the bank until the tide filled our footprints.'],
    ['crossing', 'Night crossing', 'A sailboat in the moonlight',
      'The sail went slack halfway home. We put away the chart and listened to water tapping against the hull.',
      'A point of light appeared between two rocks. The keeper was still awake.']
  ];
  const pages = new Map(), rows = new Map();
  entries.forEach(([key, title, alt, first, last]) => {
    const page = document.createElement('article');
    page.className = 'paper';
    page.dataset.key = key;
    page.innerHTML = '<header data-ss-ignore><span>Field journal</span><span class="number"></span></header>' +
      '<h2></h2><img width="360" height="264" draggable="false"><p></p><p></p>';
    page.querySelector('h2').textContent = title;
    const image = page.querySelector('img');
    image.alt = alt;
    image.src = 'catalogue/' + key + '.svg';
    page.querySelector('p').textContent = first;
    page.lastElementChild.textContent = last;
    content.append(page);
    pages.set(key, page);

    const row = $('row').content.firstElementChild.cloneNode(true);
    row.dataset.key = key;
    const miniature = page.cloneNode(true);
    miniature.removeAttribute('data-key');
    row.querySelector('.thumb').append(miniature);
    row.querySelector('.page-label').textContent = title;
    row.querySelector('[data-ss-grip]').setAttribute('aria-label', 'Move ' + title);
    list.append(row);
    rows.set(key, row);
  });
  const reader = Silsor.reader(view);
  const choice = Silsor.selection(list);
  let order = [...pages.keys()];
  const reduced = () => root.dataset.motion === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;

  function numberPages() {
    order.forEach((key, index) => {
      const row = rows.get(key);
      const number = String(index + 1).padStart(2, '0');
      row.querySelector('.number').textContent = pages.get(key).querySelector('.number').textContent = number;
      row.querySelector('[data-ss-item]').setAttribute('aria-label', 'Page ' + (index + 1) + ', ' +
        row.querySelector('.page-label').textContent);
    });
  }
  function selectionState() {
    const visible = order.filter(k => !rows.get(k).hidden);
    const keys = choice.keys;
    $('selected').textContent = keys.length + ' selected';
    $('picking').textContent = choice.picking ? 'Done' : 'Select';
    $('picking').setAttribute('aria-pressed', String(choice.picking));
    $('up').disabled = !keys.length || keys.includes(visible[0]);
    $('down').disabled = !keys.length || keys.includes(visible.at(-1));
  }
  function reveal(row) {
    if (!row || row.hidden || !list.clientHeight) return;
    const top = row.offsetTop, end = top + row.offsetHeight;
    if (top < list.scrollTop || end > list.scrollTop + list.clientHeight) {
      list.scrollTo({top: top < list.scrollTop ? top : end - list.clientHeight,
        behavior: reduced() ? 'instant' : 'smooth'});
    }
  }
  function readingState() {
    const key = reader.current, row = rows.get(key);
    const percent = Math.round(reader.scale * 100);
    $('current').textContent = 'Page ' + (order.indexOf(key) + 1) + ' of ' + order.length;
    $('words').textContent = [...pages.get(key).querySelectorAll('h2,p')]
      .reduce((n, node) => n + (node.textContent.match(/\S+/g)?.length || 0), 0) + ' words';
    $('zoom').querySelector('span').textContent = percent + '%';
    $('zoom').setAttribute('aria-label', 'Zoom, ' + percent + '%');
    if (!$('factor').matches(':active')) $('factor').value = percent;
    $('less').disabled = percent <= 10;
    $('plus').disabled = percent >= 400;
    document.querySelectorAll('[data-scale]').forEach(button => {
      button.setAttribute('aria-pressed', String(+button.dataset.scale * 100 === percent));
    });
    const item = row.querySelector('[data-ss-item]');
    if (item.hasAttribute('aria-current')) return;
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    item.setAttribute('aria-current', 'page');
    // A scroll changes the reading point. Never replace an explicit group.
    if (!choice.picking && choice.keys.length < 2 && !list.hasAttribute('data-ss-preview') &&
        !$('filter').value && !list.contains(document.activeElement)) {
      choice.select(key);
      reveal(row);
    }
  }

  list.addEventListener('ss-selection', selectionState);
  list.addEventListener('click', event => {
    const item = event.target.closest('[data-ss-item]');
    if (!item || choice.picking || event.ctrlKey || event.metaKey || event.shiftKey) return;
    reader.go(item.parentElement.dataset.key);
    if (frame.overlay) frame.dismiss();
  });
  list.addEventListener('keydown', event => {
    if (!event.defaultPrevented || choice.picking || event.altKey || event.shiftKey || event.ctrlKey || event.metaKey) return;
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) reader.go(choice.key);
  });
  $('picking').onclick = () => { choice.picking = !choice.picking; };
  $('up').onclick = () => choice.move(-1);
  $('down').onclick = () => choice.move(1);
  list.addEventListener('ss-reorder', event => {
    order = event.detail.order;
    order.forEach((key, index) => {
      const node = pages.get(key), before = content.children[index];
      if (before === node) return;
      if (content.moveBefore) content.moveBefore(node, before);
      else content.insertBefore(node, before);
    });
    numberPages();
    reader.refresh();
    readingState();
    selectionState();
    reveal(rows.get(choice.key));
  });
  $('filter').oninput = event => {
    const term = event.target.value.trim().toLowerCase();
    Silsor.reflow(list, () => {
      rows.forEach(row => {
        row.hidden = !row.querySelector('.page-label').textContent.toLowerCase().includes(term);
      });
    });
    choice.refresh();
    $('empty').hidden = !!choice.keys.length;
    selectionState();
    if (!term) reveal(rows.get(choice.key));
  };
  view.addEventListener('ss-reading', readingState);
  view.addEventListener('input', readingState);
  numberPages();
  readingState();
  selectionState();
  // Fit a small window on first use and when crossing into a smaller layout.
  // A manual zoom keeps precedence, including after a resize.
  let autoFit = true;
  const adjustWidth = () => {
    if (!autoFit) return;
    if (view.clientWidth < content.offsetWidth + 28) reader.fit();
    else if (reader.snapshot().fitting) reader.zoom(1);
  };
  window.addEventListener('resize', () => requestAnimationFrame(adjustWidth));
  view.addEventListener('wheel', event => { if (event.ctrlKey) autoFit = false; }, {passive: true});
  adjustWidth();

  const field = $('search').querySelector('input');
  function search(open) {
    $('find').setAttribute('aria-expanded', String(open));
    $('search').inert = !open;
    if (open) {
      if (frame.overlay) frame.dismiss();
      field.focus({preventScroll: true});
      field.select();
    } else {
      field.value = '';
      reader.clear();
      $('find').focus({preventScroll: true});
    }
  }
  $('find').onclick = () => search($('search').inert);
  $('endFind').onclick = () => search(false);
  $('previous').onclick = () => reader.step(-1);
  $('next').onclick = () => reader.step(1);
  field.oninput = () => reader.find(field.value);
  document.addEventListener('keydown', event => {
    if (event.isComposing || event.defaultPrevented || $('proof').open) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      search(true);
    } else if (event.key === 'Enter' && event.target === field) {
      event.preventDefault();
      reader.step(event.shiftKey ? -1 : 1);
    } else if (event.key === 'Escape' && !$('search').inert && !document.querySelector('.ss-popover[data-ss-open]')) {
      event.preventDefault();
      search(false);
    }
  });
  view.addEventListener('ss-results', ({detail: {index, count}}) => {
    $('resultCount').value = field.value.trim() ? (count ? index + ' of ' + count : 'No results') : '';
    $('previous').disabled = $('next').disabled = count < 2;
  });
  function zoom(factor) {
    autoFit = false;
    if (factor === 'fit') reader.fit();
    else reader.zoom(factor);
  }
  document.querySelectorAll('[data-scale]').forEach(button => {
    button.onclick = () => zoom(+button.dataset.scale);
  });
  document.querySelectorAll('[data-fit]').forEach(button => { button.onclick = () => zoom('fit'); });
  $('factor').oninput = e => zoom(e.target.valueAsNumber / 100);
  $('less').onclick = () => zoom(reader.targetScale - .1);
  $('plus').onclick = () => zoom(reader.targetScale + .1);
  $('preview').onclick = () => {
    const page = pages.get(reader.current);
    const copy = page.cloneNode(true);
    copy.querySelectorAll('[contenteditable], [tabindex]').forEach(node => {
      for (const attr of ['contenteditable', 'tabindex', 'role', 'data-inspected', 'aria-label']) node.removeAttribute(attr);
    });
    copy.removeAttribute('data-key');
    $('previewTitle').textContent = page.querySelector('h2').textContent;
    $('proof').querySelector('[data-ss-destination]').replaceChildren(copy);
    $('proof').scrollTop = 0;
    proof.open($('preview'), page);
  };

  function bindGroup(id, change) {
    const element = $(id);
    element.addEventListener('ss-change', event => change(event.detail.index));
    return Silsor.segmented(element);
  }
  bindGroup('theme', index => { root.dataset.tone = ['light', 'dark', 'system'][index]; });
  $('interaction').onchange = e => Silsor.input.configure({mode: e.target.value});
  $('reduce').onchange = e => { root.dataset.motion = e.target.checked ? 'reduced' : 'auto'; };
  new MutationObserver(() => {
    if ($('options').hidden) menu.reset();
  }).observe($('options'), {attributes: true, attributeFilter: ['hidden']});

  const style = (name, value) => root.style.setProperty('--' + name, value);
  const align = bindGroup('align', i => style('alignment', ['left', 'center', 'right'][i]));
  bindGroup('margins', i => style('inset', [5, 8, 11][i] + 'cqw'));
  $('guides').onclick = () => $('guides').setAttribute('aria-pressed', String(root.toggleAttribute('data-guides')));
  $('font').onchange = () => style('body-face', $('font').value === 'sans' ? 'var(--ss-font)' : 'var(--ss-reading)');
  function size(number) {
    style('size', number / 4.2 + 'cqw');
    $('pointSize').value = number;
    $('smaller').disabled = number <= 12;
    $('larger').disabled = number >= 21;
  }
  $('larger').onclick = () => size(+$('pointSize').value + 1);
  $('smaller').onclick = () => size(+$('pointSize').value - 1);
  $('resetText').onclick = () => {
    align.select(0);
    $('font').value = 'serif';
    $('font').onchange();
    size(16);
  };
  const paper = bindGroup('paper', i => style('paper', i ? '#fff' : '#fffdf7'));
  $('art').onchange = () => {
    root.toggleAttribute('data-no-art', !$('art').checked);
    $('more').hidden = !$('art').checked;
  };
  $('corners').oninput = () => {
    style('corners', +$('corners').value / 4.2 + 'cqw');
    $('radius').value = $('corners').value + ' px';
  };
  $('opacity').oninput = () => {
    style('strength', +$('opacity').value / 100);
    $('strength').value = $('opacity').value + '%';
  };
  $('resetPage').onclick = () => {
    paper.select(0);
    $('art').checked = true;
    $('corners').value = 0;
    $('opacity').value = 100;
    $('art').onchange();
    $('corners').oninput();
    $('opacity').oninput();
  };
})();
