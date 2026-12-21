// Runs gallery/gallery.js against a minimal stand-in for the DOM it touches,
// so the tag filters can be tested without a browser or a DOM library.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read, manifest } from './helpers.mjs';

async function openGallery() {
  const items = await manifest();
  const cards = items.map((item) => ({ dataset: { tags: item.tags.join(' ') }, hidden: false }));
  const filters = ['', ...new Set(items.flatMap((item) => item.tags))].map((tag) => {
    const button = { dataset: { tag }, attrs: {}, setAttribute: (name, value) => { button.attrs[name] = value; } };
    button.closest = (selector) => (selector === '.filter' ? button : null);
    return button;
  });
  const status = { textContent: '' };
  let onFilterClick;
  const group = {
    hidden: true,
    addEventListener: (type, listener) => { onFilterClick = listener; },
    querySelectorAll: () => filters,
  };
  const byId = { sources: { textContent: '{}' }, toast: {}, 'filter-status': status };
  const document = {
    getElementById: (id) => byId[id],
    querySelector: (selector) => (selector === '.filters' ? group : null),
    querySelectorAll: (selector) => (selector === '.card' ? cards : []),
    addEventListener() {},
  };
  vm.runInNewContext(await read('gallery', 'gallery.js'), { document });
  const click = (tag) => onFilterClick({ target: filters.find((button) => button.dataset.tag === tag) });
  return { items, cards, filters, status, group, click };
}

test('a tag filter shows only the matching cards and marks its button', async () => {
  const { cards, filters, group, click } = await openGallery();
  assert.equal(group.hidden, false, 'filters appear when JavaScript runs');
  click('dark');
  for (const card of cards) assert.equal(card.hidden, !card.dataset.tags.split(' ').includes('dark'));
  assert.deepEqual(filters.filter((button) => button.attrs['aria-pressed'] === 'true').map((button) => button.dataset.tag), ['dark']);
  click('');
  assert.ok(cards.every((card) => !card.hidden));
});

test('the filter status announces the right number and noun for every tag', async () => {
  const { items, status, click } = await openGallery();
  for (const tag of new Set(items.flatMap((item) => item.tags))) {
    const count = items.filter((item) => item.tags.includes(tag)).length;
    click(tag);
    assert.equal(status.textContent, `Showing ${count} ${count === 1 ? 'page' : 'pages'} tagged ${tag}`);
  }
  click('');
  assert.equal(status.textContent, `Showing all ${items.length} pages`);
});
