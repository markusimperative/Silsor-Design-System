// The catalogue supplies the content. The scripts in ui/ own the interactions.
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const { segmented, reflow, input } = window.Silsor;

  // Keep the guides beside the installed version when opened from disk.
  if (location.protocol === 'file:') {
    const repository = 'https://github.com/markusimperative/Silsor-Design-System/blob/main/';
    for (const link of all('a[href]')) {
      if (link.href.startsWith(repository)) link.href = link.href.slice(repository.length);
    }
  }

  function showInput({method, layout, focus, mode}) {
    const labels = {mouse: 'Mouse', touch: 'Touch', pen: 'Pen', keyboard: 'Keyboard'};
    byId('method').textContent = labels[method];
    byId('layout').textContent = layout === 'touch' ? 'Always visible' : 'On hover or focus';
    byId('cue').textContent = focus === 'ring' ? 'Outline' : 'Underline';
    byId('inputMode').value = mode;
    byId('focusRing').checked = focus === 'ring';
  }
  showInput(input.state);
  document.addEventListener('ss-input-change', e => showInput(e.detail));
  byId('inputMode').onchange = e => input.configure({mode: e.target.value});
  byId('focusRing').onchange = e => input.configure({focus: e.target.checked ? 'ring' : 'subtle'});
  byId('pin').onclick = e => {
    const pin = e.currentTarget;
    const wasPinned = pin.getAttribute('aria-pressed') === 'true';
    pin.setAttribute('aria-pressed', String(!wasPinned));
    pin.textContent = wasPinned ? 'Pin' : 'Unpin';
  };

  byId('tone').addEventListener('ss-change', ({detail}) => {
    root.dataset.tone = ['light', 'dark', 'system'][detail.index];
  });
  byId('motion').addEventListener('change', event => {
    root.dataset.motion = event.target.checked ? 'reduced' : 'system';
  });
  function accent(name) {
    root.dataset.accent = name;
    for (const setting of all('.swatch input')) setting.checked = setting.value === name;
    for (const sample of all('[data-colour]')) sample.setAttribute('aria-pressed', String(sample.dataset.colour === name));
  }
  for (const radio of all('.swatch input')) radio.onchange = () => accent(radio.value);
  for (const sample of all('[data-colour]')) sample.onclick = () => accent(sample.dataset.colour);

  // The navigation highlight follows the reading position without moving focus.
  const links = all('nav a[href^="#"]');
  const nav = document.querySelector('nav');
  let active;
  function follow() {
    const next = window.scrollY + innerHeight >= root.scrollHeight - 2 ? links.at(-1) :
      links.findLast(link => byId(link.hash.slice(1)).getBoundingClientRect().top <= 165) || links[0];
    if (active === next) return;
    active?.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'location');
    active = next;
    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = next.offsetLeft - (nav.clientWidth - next.offsetWidth) / 2;
    }
  }
  window.addEventListener('scroll', follow, {passive: true});
  window.addEventListener('resize', follow);
  follow();

  const activity = window.Silsor.activity(byId('sampleStatus'));
  const messages = {
    idle: 'Ready for review', processing: 'Checking passages', loading: 'Loading notes',
    complete: 'Review complete', error: 'Notes unavailable. Try again.'
  };
  for (const button of all('[data-phase]')) {
    button.onclick = () => {
      for (const choice of all('[data-phase]')) choice.setAttribute('aria-pressed', String(choice === button));
      const phase = button.dataset.phase;
      activity.set(phase, messages[phase]);
      const code = document.querySelector('[data-example="activity"] code');
      code.textContent = examples.activity.slice(0, -2).concat(
        "  status.set('" + phase + "', '" + messages[phase] + "')", '</script>').join('\n');
    };
  }

  const names = {coast: 'Coastal light', hills: 'Inland trail'};
  function chosen(items, button) {
    for (const item of items) {
      if (item === button) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
  }
  for (const button of all('[data-page]')) button.onclick = () => {
    const n = button.dataset.page;
    const key = n === '1' ? 'coast' : 'hills';
    for (const tab of all('.rail [role=tabpanel]')) {
      chosen(tab.querySelectorAll('button'), tab.querySelector('[data-page="' + n + '"]'));
    }
    const preview = document.querySelector('.preview');
    preview.querySelector('.number').textContent = '0' + n + ' / 02';
    preview.querySelector('.headline').textContent = names[key];
    preview.querySelector('img').src = 'catalogue/' + key + '.svg';
    byId('counter').textContent = 'Page ' + n + ' of 2';
  };

  const presets = [[5,5], [8,10], [12,15]];
  const sheet = document.querySelector('.workspace');
  byId('margins').addEventListener('ss-preview', ({detail: {position}}) => {
    const i = Math.floor(position);
    const blend = axis => presets[i][axis] + (presets[Math.ceil(position)][axis] - presets[i][axis]) * (position - i);
    sheet.style.setProperty('--top', blend(0) + '%');
    sheet.style.setProperty('--side', blend(1) + '%');
  });
  byId('margins').addEventListener('ss-change', ({detail: {index}}) => {
    byId('vertical').textContent = presets[index][0] + '%';
    byId('horizontal').textContent = presets[index][1] + '%';
  });
  byId('resetMargins').onclick = () => segmented(byId('margins')).select(1);

  const form = byId('caption');
  const submit = form.querySelector('[type=submit]');
  const result = byId('captionValue');
  const readCaption = () => [byId('label').value.trim(), byId('size').value, byId('showCaption').checked];
  let applied = readCaption();
  function preview() {
    const [label, size, visible] = readCaption();
    byId('sizeValue').value = size + ' px';
    result.style.fontSize = size + 'px';
    result.textContent = visible ? label : '';
    submit.disabled = !label || readCaption().every((value, i) => value === applied[i]);
    submit.textContent = 'Apply';
  }
  form.oninput = preview;
  form.onsubmit = event => {
    event.preventDefault();
    applied = readCaption();
    submit.disabled = true;
    submit.textContent = 'Applied';
  };
  form.onreset = () => requestAnimationFrame(preview);

  const image = document.querySelector('.panel-play figure img');
  const title = document.querySelector('.panel-play figcaption');
  byId('titleSwitch').onchange = e => { title.style.visibility = e.target.checked ? 'visible' : 'hidden'; };
  byId('rounding').oninput = e => {
    image.style.borderRadius = e.target.value + 'px';
    byId('roundingValue').value = e.target.value + ' px';
  };
  byId('opacity').oninput = e => {
    image.style.opacity = e.target.value / 100;
    byId('opacityValue').value = e.target.value + '%';
  };
  for (const button of all('[data-image]')) button.onclick = () => {
    chosen(all('[data-image]'), button);
    image.src = 'catalogue/' + button.dataset.image + '.svg';
    title.textContent = names[button.dataset.image];
  };

  const books = byId('books');
  let serial = 0, copies = 0;
  const items = () => [...books.querySelectorAll(':scope > [data-key]')];
  function makeBook(key, name) {
    const book = byId('book').content.firstElementChild.cloneNode(true);
    book.dataset.key = String(++serial);
    book.dataset.cover = key;
    book.querySelector('strong').textContent = name;
    book.querySelector('img').src = 'catalogue/' + key + '.svg';
    for (const action of ['Duplicate','Remove']) {
      const button = book.querySelector('[data-' + action.toLowerCase() + ']');
      button.title = action + ' ' + name;
      button.setAttribute('aria-label', button.title);
    }
    return book;
  }
  function seed() {
    return [makeBook('coast','Coastal light'), makeBook('hills','Inland trail'), makeBook('coast','Headland')];
  }
  function describe(action = '') {
    const count = items().length;
    byId('order').disabled = count < 2;
    byId('message').textContent = action + (count ? count + (count === 1 ? ' page' : ' pages') : 'Use Reset to bring the pages back.');
  }
  books.append(...seed());
  describe();
  books.addEventListener('click', e => {
    const action = e.target.closest('button');
    const book = action?.closest('[data-key]');
    if (!book) return;
    if (action.hasAttribute('data-duplicate')) {
      const duplicate = makeBook(book.dataset.cover, 'Copy ' + (++copies));
      reflow(books, () => book.after(duplicate), {from: book.dataset.key, copy: duplicate.dataset.key});
      describe('Duplicated. ');
    } else {
      reflow(books, () => book.remove());
      if (!items().length) byId('resetCollection').focus({preventScroll:true});
      describe('Removed. ');
    }
  });
  byId('view').addEventListener('ss-change', e => {
    reflow(books, () => books.toggleAttribute('data-list', e.detail.index === 1));
  });
  byId('order').onclick = () => reflow(books, () => books.append(...items().reverse()));
  byId('resetCollection').onclick = () => {
    copies = 0;
    reflow(books, () => books.replaceChildren(...seed()));
    describe('Restored. ');
  };

  // Each snippet is a small example for the files in ui/.
  const examples = {
    icons: [],
    input: [
      '<script defer src="ui/input.js"></script>',
      '<div>',
      '  Inland trail',
      '  <button class="ss-button ss-reveal" type="button">Pin</button>',
      '</div>'
    ],
    segments: [
      '<!-- Add data-sizing="content" for unequal choices. -->',
      '<div class="ss-segmented" role="group" aria-label="Margins" id="margins">',
      '  <button type="button" aria-pressed="false">Narrow</button>',
      '  <button type="button" aria-pressed="true">Normal</button>',
      '  <button type="button" aria-pressed="false">Wide</button>',
      '</div>',
      '<script>',
      '  const group = document.getElementById("margins");',
      '  group.addEventListener("ss-change", event => console.log(event.detail.index));',
      '</script>'
    ],
    controls: [
      '<label>Caption <input class="ss-input" value="Coastal light"></label>',
      '<label>Visible <input type="checkbox" class="ss-switch" role="switch" checked></label>',
      '<button class="ss-button" type="button" data-style="primary">Apply</button>'
    ],
    panels: [
      '<button type="button" class="ss-button" data-ss-toggle',
      '        aria-controls="edit" aria-expanded="true">Edit</button>',
      '<aside id="edit" class="ss-panel" data-side="right" data-ss-adaptive aria-label="Edit">',
      '  <div><details><summary>Shape</summary>Corner options</details></div>',
      '</aside>',
      '<button type="button" class="ss-button" data-ss-toggle',
      '        aria-controls="options" aria-expanded="false">Options</button>',
      '<div id="options" class="ss-popover" role="dialog" aria-label="Options" hidden>',
      '  <button type="button" class="ss-button" data-ss-close>Done</button>',
      '</div>'
    ],
    collections: [
      '<!-- Keep data-ss-cover on the moving part. -->',
      '<div class="ss-collection" id="pages">',
      '  <div data-key="1"><span data-ss-cover>01</span> <strong>Coastal light</strong></div>',
      '  <div data-key="2"><span data-ss-cover>02</span> <strong>Inland trail</strong></div>',
      '</div>',
      '<button type="button" id="sort">Reverse order</button>',
      '<script>',
      '  const pages = document.getElementById("pages");',
      '  document.getElementById("sort").onclick = () => {',
      '    Silsor.reflow(pages, () => {',
      '      const items = pages.querySelectorAll("[data-key]");',
      '      pages.append(...Array.from(items).reverse());',
      '    });',
      '  };',
      '</script>'
    ],
    activity: [
      '<span id="reviewStatus" class="ss-activity">Ready for review</span>',
      '<script>',
      "  const status = Silsor.activity(document.getElementById('reviewStatus'))",
      "  status.set('idle', 'Ready for review')",
      '</script>'
    ],
    tokens: ['<html lang="en" data-tone="dark" data-accent="violet">', '<!-- Apply these attributes to your existing html element. -->'],
    start: [
      '<link rel="stylesheet" href="ui/foundations.css">',
      ...['controls','segmented','panels','collection','surfaces','selection','reader','frame','inspector','text-anchor','annotations','outline','activity']
        .map(name => '<link rel="stylesheet" href="ui/' + name + '.css">'),
      ...['input','segmented','panels','collection','surfaces','selection','reader','frame','inspector','text-anchor','annotations','outline','activity']
        .map(name => '<script defer src="ui/' + name + '.js"></script>')
    ]
  };
  function selectIcon(button) {
    for (const choice of all('[data-symbol]')) choice.setAttribute('aria-pressed', String(choice === button));
    const sizes = document.querySelector('.icon-sizes');
    const glyph = button.querySelector('svg');
    sizes.replaceChildren();
    for (const size of ['small', 'default', 'large']) {
      const sample = document.createElement('span');
      const svg = glyph.cloneNode(true);
      if (size !== 'default') svg.dataset.size = size;
      sizes.appendChild(sample).append(svg);
      sample.append(' ' + svg.getBoundingClientRect().width + ' px');
    }
    const example = document.querySelector('[data-example="icons"]');
    examples.icons = [
      '<button class="ss-button" data-style="icon" type="button" aria-label="' + button.dataset.symbol + '">',
      '  ' + glyph.outerHTML,
      '</button>'
    ];
    example.querySelector('code').textContent = examples.icons.join('\n');
    example.querySelector('[data-copy]').textContent = 'Copy';
  }
  for (const icon of all('[data-symbol]')) icon.onclick = () => selectIcon(icon);
  selectIcon(document.querySelector('[data-symbol]'));
  for (const example of all('[data-example]')) {
    const code = example.querySelector('code');
    const copy = example.querySelector('button');
    code.textContent = examples[example.dataset.example].join('\n');
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        copy.textContent = 'Copied';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        copy.textContent = 'Selected';
      }
      setTimeout(() => { copy.textContent = 'Copy'; }, 1700);
    };
  }
})();
