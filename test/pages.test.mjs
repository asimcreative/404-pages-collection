import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  read, exists, manifest, pageFolders, tags, elements, accessibleText,
  externalResources, externalInCss, externalInJs, duplicateIds, accessibilityProblems,
} from './helpers.mjs';

const items = await manifest();

test('collection.json lists every page folder exactly once', async () => {
  const slugs = items.map((item) => item.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'duplicate slugs in collection.json');
  assert.deepEqual([...slugs].sort(), (await pageFolders()).sort(), 'collection.json and pages/ disagree');
  assert.ok(items.length >= 12, `expected at least 12 pages, found ${items.length}`);
});

test('every manifest entry has a title, description and tags', () => {
  for (const item of items) {
    assert.match(item.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, `bad slug: ${item.slug}`);
    assert.ok(item.title?.trim(), `${item.slug}: missing title`);
    assert.ok(item.description?.trim().length > 30, `${item.slug}: description is too short`);
    assert.ok(Array.isArray(item.tags) && item.tags.length > 0, `${item.slug}: needs tags`);
  }
});

for (const { slug } of items) {
  test(`${slug}: page files, structure and accessibility`, async (t) => {
    assert.ok(await exists('pages', slug, 'index.html'), 'index.html is missing');
    assert.ok(await exists('pages', slug, 'style.css'), 'style.css is missing');

    const html = await read('pages', slug, 'index.html');
    const css = await read('pages', slug, 'style.css');
    const hasJs = await exists('pages', slug, 'script.js');
    const js = hasJs ? await read('pages', slug, 'script.js') : '';

    await t.test('links its own stylesheet and script with relative paths', () => {
      assert.match(html, /<link rel="stylesheet" href="style\.css">/);
      assert.equal(/<script src="script\.js" defer><\/script>/.test(html), hasJs, 'script.js and the <script> tag must go together');
    });

    await t.test('has the essential head tags', () => {
      assert.match(html, /^<!DOCTYPE html>/);
      assert.match(html, /<html lang="[a-z]{2}(-[A-Za-z]+)?"/);
      assert.match(html, /<meta charset="utf-8">/);
      assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
      assert.match(html, /<title>[^<]*404[^<]*<\/title>/, 'title should mention 404');
      assert.match(html, /<meta name="description" content="[^"]{40,}">/);
      assert.match(html, /<meta name="theme-color"/);
    });

    await t.test('has one <main> and one <h1> that says 404 to everyone', () => {
      assert.equal(tags(html, 'main').length, 1, 'exactly one <main>');
      const headings = elements(html, 'h1');
      assert.equal(headings.length, 1, 'exactly one <h1>');
      const text = accessibleText(headings[0].inner);
      assert.match(text, /404|not found/i, `h1 should announce the error, got "${text}"`);
    });

    await t.test('has a home link with a note on where to point it', () => {
      assert.ok(elements(html, 'a').some((a) => a.attrs.href === '../../'), 'missing home link to ../../');
      assert.match(html, /<!--[^>]*home page[^>]*-->/i, 'missing comment explaining the home link');
    });

    await t.test('makes no external requests', () => {
      assert.deepEqual(externalResources(html), []);
      assert.deepEqual(externalInCss(css), []);
      assert.deepEqual(externalInJs(js), []);
    });

    await t.test('uses unique ids', () => {
      assert.deepEqual(duplicateIds(html), []);
    });

    await t.test('images, SVGs, links, buttons and fields are accessible', () => {
      assert.deepEqual(accessibilityProblems(html), []);
    });

    await t.test('styles keyboard focus and respects reduced motion', () => {
      assert.match(css, /:focus-visible/, 'no :focus-visible style');
      // Forced colors (Windows high contrast) drop box-shadow, so a removed outline leaves no focus indicator.
      assert.doesNotMatch(css, /outline(-style|-width)?\s*:\s*(none|0)\b/, 'use "outline: 2px solid transparent" instead of removing the outline');
      if (/@keyframes|animation\s*:/.test(css)) {
        assert.match(css, /@media \(prefers-reduced-motion: reduce\)/, 'animates without a reduced-motion fallback');
      }
    });
  });
}
