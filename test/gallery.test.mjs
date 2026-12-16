import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGallery, singleFile, loadCollection } from '../scripts/build.mjs';
import {
  read, tags, elements, accessibleText, externalResources, externalInCss, externalInJs,
  duplicateIds, accessibilityProblems,
} from './helpers.mjs';

const html = await read('index.html');
const items = await loadCollection();
const canonical = 'https://asimcreative.github.io/404-pages-collection/';

const meta = (key, value) => tags(html, 'meta').find((tag) => tag.attrs[key] === value)?.attrs.content;

test('index.html matches a fresh build', async () => {
  assert.equal(html, await buildGallery(), 'run npm run build');
});

test('gallery has SEO and social tags', () => {
  assert.match(html, /<html lang="en">/);
  const title = elements(html, 'title')[0]?.inner || '';
  assert.ok(title.length >= 20 && title.length <= 70, `title length ${title.length}`);
  assert.ok((meta('name', 'description') || '').length >= 70, 'meta description too short');
  assert.equal(tags(html, 'link').find((tag) => tag.attrs.rel === 'canonical')?.attrs.href, canonical);
  assert.equal(meta('property', 'og:url'), canonical);
  assert.ok(meta('property', 'og:title'));
  assert.ok(meta('property', 'og:description'));
  assert.equal(meta('property', 'og:type'), 'website');
  assert.ok(meta('name', 'twitter:card'));
});

test('gallery headings are in order', () => {
  assert.equal(elements(html, 'h1').length, 1);
  assert.ok(elements(html, 'h2').length >= 2);
  assert.equal(elements(html, 'h3').filter((h) => !h.inner.includes('<')).length >= items.length, true);
});

test('gallery has a skip link and the footer credit', () => {
  assert.match(html, /<a class="skip" href="#pages">/);
  const footer = html.slice(html.indexOf('<footer'));
  assert.match(footer, /Built by <a href="https:\/\/www\.asimsaleem\.dev">Muhammad Asim Saleem<\/a>/);
});

test('every page has a card with a preview, an open link and copy buttons', () => {
  for (const item of items) {
    const start = html.indexOf(`<article class="card" id="page-${item.slug}"`);
    assert.ok(start > -1, `no card for ${item.slug}`);
    const card = html.slice(start, html.indexOf('</article>', start));
    assert.match(card, new RegExp(`<iframe src="pages/${item.slug}/index\\.html" title="[^"]+" loading="lazy"`));
    assert.match(card, new RegExp(`<a class="open" href="pages/${item.slug}/index\\.html">`));
    for (const kind of ['html', 'css', 'single']) {
      assert.match(card, new RegExp(`data-kind="${kind}"`), `${item.slug}: missing ${kind} copy button`);
    }
    assert.equal(card.includes('data-kind="js"'), Boolean(item.js), `${item.slug}: JS button mismatch`);
  }
});

test('embedded sources match the files and cannot close the script tag', () => {
  const raw = html.match(/<script type="application\/json" id="sources">([\s\S]*?)<\/script>/)[1];
  assert.ok(!raw.includes('<'), 'raw "<" inside the JSON block');
  const sources = JSON.parse(raw);
  for (const item of items) {
    assert.equal(sources[item.slug].html, item.html);
    assert.equal(sources[item.slug].css, item.css);
    assert.equal(sources[item.slug].js, item.js ?? undefined);
  }
});

test('single-file copies inline the CSS and JavaScript', () => {
  for (const item of items) {
    const out = singleFile(item);
    assert.ok(!out.includes('href="style.css"'), `${item.slug}: still links style.css`);
    assert.ok(out.includes(item.css.trim().split('\n').at(-1).trim()), `${item.slug}: CSS not inlined`);
    assert.match(out, /<style>\n/);
    if (item.js) {
      assert.ok(!out.includes('src="script.js"'), `${item.slug}: still loads script.js`);
      assert.match(out, /<script>\n[\s\S]+<\/script>\n<\/body>/, `${item.slug}: script should sit at the end of <body>`);
    }
  }
});

test('gallery makes no external requests and passes the accessibility checks', async () => {
  assert.deepEqual(externalResources(html), []);
  assert.deepEqual(externalInCss(await read('gallery', 'gallery.css')), []);
  assert.deepEqual(externalInJs(await read('gallery', 'gallery.js')), []);
  assert.deepEqual(duplicateIds(html), []);
  assert.deepEqual(accessibilityProblems(html), []);
});

test('copy buttons name the page they copy', () => {
  for (const button of elements(html, 'button').filter((b) => b.attrs.class === 'copy')) {
    assert.match(accessibleText(button.inner), /^Copy .+ for .+$/);
  }
});
