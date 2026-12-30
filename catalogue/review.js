// The journal owns the fictional reviews and ephemeral edits. The public
// controls only need native ranges, presentation labels and stable keys.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const view = $('reading');
  const content = view.querySelector('[data-ss-content]');
  const frame = Silsor.frame(document.querySelector('.ss-frame'));
  const reader = Silsor.reader(view);
  const anchor = Silsor.textAnchor(content, {viewport: view});
  const annotations = Silsor.annotations(view);
  const inspector = Silsor.inspector($('inspector'));
  const status = Silsor.activity($('journalState'));
  const browse = Silsor.segmented($('browse'));
  const navigation = Silsor.outline($('outline'));
  const pages = () => [...content.children];
  const pageOf = node => (node.nodeType === 1 ? node : node.parentElement)?.closest('.paper');
  const target = id => document.querySelector('.ss-persistent [aria-controls="' + id + '"]');
  const expand = id => {
    const button = target(id);
    if (button.getAttribute('aria-expanded') !== 'true') button.click();
  };
  const notes = new Map();
  let selected, selection, activeId, changed, sequence = 0;
  let selectedText = '', draftRange;
  const count = text => {
    const n = text.match(/\S+/g)?.length || 0;
    return n + (n === 1 ? ' word' : ' words');
  };

  function report(message) {
    clearTimeout(changed);
    status.set('complete', message);
    changed = setTimeout(() => status.set('idle', 'Local demo'), 2100);
  }
  function add(range, text, variants) {
    const id = 'entry-' + ++sequence;
    const kind = variants ? 'review' : 'note';
    const label = (variants ? 'Review ' : 'Note ') + sequence;
    notes.set(id, {id, number: sequence, label, kind, range, text, variants});
    return id;
  }
  function sample(page, paragraph, quote, text, variants) {
    const node = pages()[page].querySelectorAll('p')[paragraph].firstChild;
    const start = node.data.indexOf(quote);
    if (start < 0) return;
    const range = new Range();
    range.setStart(node, start);
    range.setEnd(node, start + quote.length);
    add(range, text, variants);
  }
  sample(0, 0, 'the keeper lit the lamp', 'The lamp appears again on the final page. Keep this detail.');
  sample(0, 1, 'the glass caught the last of the sun and the first of the flame',
    'Compare two ways to describe the light.', [
      'the last sunlight and the first flame shared a pane of glass',
      'sunlight lingered in the glass as the lamp caught fire'
    ]);
  sample(1, 0, 'bend', 'Mark the turn on the walking map.');
  sample(2, 0, 'a thin thread of water joined its toes to the lagoon', 'Try a shorter image.', [
    'water trailed from its toes', 'it drew a silver line out of the lagoon'
  ]);
  sample(3, 1, 'The keeper was still awake.', 'This echoes the first page.');

  function outline() {
    const shown = [...notes.values()].filter(item =>
      content.contains(item.range.commonAncestorContainer) && !item.range.collapsed);
    shown.sort((a, b) => a.range.compareBoundaryPoints(Range.START_TO_START, b.range));
    annotations.set(shown);
    navigation.set(pages().map((page, index) => ({
      id: page.dataset.key, kind: 'heading', page: index + 1,
      label: page.querySelector('h2').textContent.trim() || 'Untitled',
      children: shown.filter(item => pageOf(item.range.startContainer) === page).map(item => ({
        id: item.id, kind: item.kind, label: item.range.toString(), page: index + 1
      }))
    })));
    follow();
  }
  function follow() {
    $('place').textContent = 'Page ' + (pages().findIndex(p => p.dataset.key === reader.current) + 1) + ' of ' + pages().length;
    navigation.follow(activeId || reader.current);
  }
  view.addEventListener('ss-reading', follow);
  view.addEventListener('ss-annotation', ({detail: {id, action}}) => {
    activeId = action === 'open' ? id : null;
    if (action === 'remove') {
      notes.delete(id);
      report('Removed');
      outline();
    } else follow();
  });
  $('outline').addEventListener('ss-navigate', ({detail: {id}}) => {
    if (frame.overlay) frame.dismiss();
    const item = notes.get(id);
    if (item) {
      reader.reveal(item.range);
      annotations.open(id);
    } else {
      annotations.close();
      reader.go(id);
    }
  });
  $('firstPage').onclick = () => {
    if (frame.overlay) frame.dismiss();
    annotations.close();
    reader.go(pages()[0].dataset.key);
  };
  $('browse').addEventListener('ss-change', ({detail: {index}}) => {
    $('outlineFoot').hidden = !index;
    if (index) follow();
    else {
      const row = $('order').querySelector('[aria-current]');
      if (row && !row.closest('[hidden]')) row.scrollIntoView({block: 'nearest'});
    }
  });
  $('seeNotes').onclick = () => { expand('pages'); browse.select(1); $('outlineTab').focus({preventScroll: true}); };

  // Reinserted nodes can lose native ranges. Preserve their live endpoints
  // immediately around a host reorder, with no serialization of document text.
  let endpoints;
  $('order').addEventListener('ss-reorder', () => {
    endpoints = [...notes.values()].map(({range}) =>
      [range, range.startContainer, range.startOffset, range.endContainer, range.endOffset]);
  }, true);
  $('order').addEventListener('ss-reorder', () => {
    for (const [range, start, from, end, to] of endpoints) {
      range.setStart(start, from);
      range.setEnd(end, to);
    }
    endpoints = null;
    outline();
  });

  function mirror(element) {
    const page = pageOf(element);
    const row = $('order').querySelector('[data-key="' + page.dataset.key + '"]');
    const mirror = row.querySelector('.paper').children[[...page.children].indexOf(element)];
    mirror.style.cssText = element.style.cssText;
    if (element.tagName !== 'IMG') mirror.textContent = element.innerText;
    if (element.tagName === 'H2') {
      const label = element.textContent.trim() || 'Untitled';
      row.querySelector('.page-label').textContent = label;
      row.querySelector('[data-ss-item]').setAttribute('aria-label', 'Page ' + (pages().indexOf(page) + 1) + ', ' + label);
      row.querySelector('[data-ss-grip]').setAttribute('aria-label', 'Move ' + label);
    }
  }

  const imageAlign = Silsor.segmented($('imageAlign'));
  function choose(node) {
    selected?.removeAttribute('data-inspected');
    selected = node;
    if (node) node.setAttribute('data-inspected', '');
    $('quickNote').hidden = true;
    selection = null;
    selectedText = '';
    if (!node) {
      inspector.show('journal');
      return;
    }
    const key = pageOf(node).dataset.key + '-' + [...pageOf(node).children].indexOf(node);
    if (node.tagName === 'IMG') {
      inspector.show('image', key);
      $('imageDescription').textContent = node.alt;
      $('imageWidth').value = parseFloat(node.style.width) || 100;
      $('imagePercent').value = $('imageWidth').value + '%';
      $('saturation').value = node.dataset.saturation ?? 100;
      $('toneValue').value = $('saturation').value + '%';
      imageAlign.select(+(node.dataset.align ?? 1));
    } else {
      inspector.show('text', key);
      $('kind').textContent = node.tagName === 'H2' ? 'Heading' : 'Paragraph';
      $('wordCount').textContent = count(node.textContent);
      $('emphasis').checked = node.style.fontStyle === 'italic';
      $('spacing').value = node.style.lineHeight ? +node.style.lineHeight * 100 : node.tagName === 'H2' ? 103 : 144;
      $('leading').value = (+$('spacing').value / 100).toFixed(2);
    }
  }
  const texts = content.querySelectorAll('p, h2');
  texts.forEach(node => {
    node.contentEditable = 'plaintext-only';
    node.spellcheck = false;
    node.setAttribute('aria-label', node.tagName === 'H2' ? 'Journal heading' : 'Journal paragraph');
  });
  for (const image of content.querySelectorAll('img')) {
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', 'Edit illustration. ' + image.alt);
    image.addEventListener('click', () => {
      choose(image);
      if (frame.overlay) expand('edit');
    });
    image.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        image.click();
      }
    });
  }
  content.addEventListener('focusin', e => {
    if (e.target.matches('p, h2, img')) choose(e.target);
  });
  content.addEventListener('click', e => {
    if (e.target.matches('article,header')) choose(null);
  });
  content.addEventListener('input', event => {
    const node = event.target;
    if (!node.matches('p, h2')) return;
    $('wordCount').textContent = count(node.textContent);
    mirror(node);
    if (!event.isComposing) {
      outline();
      reader.refresh();
    }
  });
  function journal() {
    getSelection().removeAllRanges();
    choose(null);
  }
  for (const button of document.querySelectorAll('[data-journal]')) button.onclick = journal;
  $('emphasis').onchange = e => {
    selected.style.fontStyle = e.target.checked ? 'italic' : '';
    mirror(selected);
  };
  $('spacing').oninput = e => {
    selected.style.lineHeight = e.target.value / 100;
    $('leading').value = (+selected.style.lineHeight).toFixed(2);
    mirror(selected);
  };
  function editImage() {
    const image = selected;
    if (image?.tagName !== 'IMG') return;
    const align = image.dataset.align ?? '1';
    image.style.width = $('imageWidth').value + '%';
    image.style.marginInline = ['0 auto', 'auto', 'auto 0'][+align];
    image.dataset.saturation = $('saturation').value;
    image.style.filter = 'saturate(' + image.dataset.saturation + '%)';
    $('toneValue').value = image.dataset.saturation + '%';
    $('imagePercent').value = image.style.width;
    mirror(image);
  }
  $('imageWidth').oninput = $('saturation').oninput = editImage;
  $('imageAlign').addEventListener('ss-change', e => {
    selected.dataset.align = e.detail.index;
    editImage();
  });
  $('clearImage').onclick = () => {
    $('imageWidth').value = $('saturation').value = 100;
    imageAlign.select(1);
    editImage();
  };
  $('art').addEventListener('change', () => {
    for (const image of content.querySelectorAll('img')) image.tabIndex = $('art').checked ? 0 : -1;
  });

  function selectPassage() {
    if (!selected?.matches('h2,p')) return;
    const range = new Range();
    range.selectNodeContents(selected);
    selected.focus({preventScroll: true});
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    anchor.refresh();
  }
  $('selectText').onclick = selectPassage;
  content.addEventListener('ss-text-anchor', ({detail: {range}}) => {
    if (!range || !content.contains(document.activeElement)) return;
    const node = document.activeElement;
    if (!node.matches('h2,p') || !node.contains(range.commonAncestorContainer)) return;
    const text = range.toString().trim();
    if (!text) {
      if (node !== selected || selection) choose(node);
      return;
    }
    if (node !== selected) choose(node);
    if (selection && selectedText === text && selection.compareBoundaryPoints(Range.START_TO_START, range) === 0) return;
    // Keep an unfinished note only when its original words are reselected.
    if (draftRange && (draftRange.compareBoundaryPoints(Range.START_TO_START, range) !== 0 ||
        draftRange.compareBoundaryPoints(Range.END_TO_END, range) !== 0)) {
      $('comment').value = '';
      $('addNote').disabled = true;
    }
    selection = range.cloneRange();
    draftRange = selection;
    selectedText = text;
    inspector.show('selection', pageOf(node).dataset.key);
    $('excerpt').textContent = text;
    $('selectionCount').textContent = count(text);
    $('quickNote').hidden = false;
  });
  function compose() {
    if (!selection || selection.collapsed) return;
    expand('edit');
    $('comment').focus({preventScroll: true});
  }
  $('quickNote').onclick = compose;
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || $('proof').open) return;
    if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'm') {
      if (!selection && selected?.matches('p,h2')) selectPassage();
      if (selection) { e.preventDefault(); compose(); }
    }
  });
  $('comment').oninput = () => { $('addNote').disabled = !$('comment').value.trim(); };
  $('cancelNote').onclick = () => {
    $('comment').value = '';
    $('comment').oninput();
    journal();
  };
  $('noteForm').onsubmit = e => {
    e.preventDefault();
    const text = $('comment').value.trim();
    if (!text || !selection || selection.collapsed) return;
    const range = selection.cloneRange();
    const id = add(range, text);
    $('cancelNote').click();
    if (frame.overlay) frame.dismiss();
    outline();
    reader.reveal(range);
    annotations.open(id);
    report('Note added');
  };

  outline();
  if (location.hash === '#review') browse.select(1);
})();
