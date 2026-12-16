#!/usr/bin/env node
// Builds the gallery (index.html at the repo root) from gallery/template.html,
// collection.json and the files in pages/<slug>/.
//
//   npm run build            write index.html
//   node scripts/build.mjs --check   exit 1 if index.html is out of date
//
// The source of every page is embedded in index.html so the copy buttons work
// on GitHub Pages and when the file is opened straight from disk.

import { readFile, readdir, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));

const exists = (path) => access(path).then(() => true, () => false);

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Read collection.json and every page folder it lists. */
export async function loadCollection() {
  const manifest = JSON.parse(await readFile(join(root, 'collection.json'), 'utf8'));
  const folders = (await readdir(join(root, 'pages'), { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const listed = new Set(manifest.map((item) => item.slug));
  const orphans = folders.filter((name) => !listed.has(name));
  if (orphans.length) throw new Error(`Folders missing from collection.json: ${orphans.join(', ')}`);

  return Promise.all(manifest.map(async (item) => {
    const dir = join(root, 'pages', item.slug);
    const html = await readFile(join(dir, 'index.html'), 'utf8');
    const css = await readFile(join(dir, 'style.css'), 'utf8');
    const js = (await exists(join(dir, 'script.js'))) ? await readFile(join(dir, 'script.js'), 'utf8') : null;
    return { ...item, html, css, js };
  }));
}

/**
 * Turn a page into one file: the stylesheet goes into a <style> block and the
 * script into an inline <script> at the end of <body>. Handy as a real server
 * 404 page, where relative paths to style.css would break on nested URLs.
 */
export function singleFile({ html, css, js }) {
  const indent = (text, pad) => text.trimEnd().split('\n').map((line) => (line ? pad + line : line)).join('\n');
  let out = html.replace(
    /^([ \t]*)<link rel="stylesheet" href="style\.css">\n/m,
    // A function replacement keeps any "$" in the sources literal.
    (_, pad) => `${pad}<style>\n${indent(css, pad + '  ')}\n${pad}</style>\n`,
  );
  if (js) {
    out = out.replace(/^[ \t]*<script src="script\.js" defer><\/script>\n/m, '');
    out = out.replace(/^([ \t]*)<\/body>/m, (_, pad) => `${pad}  <script>\n${indent(js, pad + '    ')}\n${pad}  </script>\n${pad}</body>`);
  }
  return out;
}

function card(item, index) {
  const title = escapeHtml(item.title);
  const tags = item.tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join('');
  const button = (kind, label) =>
    `<button type="button" class="copy" data-slug="${item.slug}" data-kind="${kind}">${label}<span class="sr-only"> for ${title}</span></button>`;
  return `        <article class="card" id="page-${item.slug}" data-tags="${escapeHtml(item.tags.join(' '))}">
          <div class="preview" inert>
            <iframe src="pages/${item.slug}/index.html" title="Preview of the ${title} 404 page" loading="lazy" tabindex="-1"></iframe>
          </div>
          <div class="card-body">
            <p class="card-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</p>
            <h3>${title}</h3>
            <p class="card-text">${escapeHtml(item.description)}</p>
            <ul class="tags" aria-label="Tags">${tags}</ul>
            <div class="actions">
              <a class="open" href="pages/${item.slug}/index.html">Open full page<span class="sr-only">: ${title}</span></a>
              ${button('html', 'Copy HTML')}
              ${button('css', 'Copy CSS')}
              ${item.js ? button('js', 'Copy JS') : ''}
              ${button('single', 'Copy single file')}
            </div>
          </div>
        </article>`.replace(/\n\s+\n/g, '\n');
}

export async function buildGallery() {
  const items = await loadCollection();
  const template = await readFile(join(root, 'gallery', 'template.html'), 'utf8');

  const sources = Object.fromEntries(items.map((item) => [item.slug, {
    html: item.html,
    css: item.css,
    ...(item.js ? { js: item.js } : {}),
    single: singleFile(item),
  }]));
  // Escaping "<" keeps the JSON from ever closing the <script> element early.
  const json = JSON.stringify(sources).replace(/</g, '\\u003c');

  const tags = [...new Set(items.flatMap((item) => item.tags))].sort();
  const filters = tags
    .map((tag) => `<button type="button" class="filter" data-tag="${escapeHtml(tag)}" aria-pressed="false">${escapeHtml(tag)}</button>`)
    .join('\n          ');

  return template
    .replaceAll('{{COUNT}}', () => String(items.length))
    .replaceAll('{{COUNT_JS}}', () => String(items.filter((item) => item.js).length))
    .replaceAll('{{FILTERS}}', () => filters)
    .replaceAll('{{CARDS}}', () => items.map(card).join('\n'))
    .replaceAll('{{SOURCES}}', () => json);
}

async function main() {
  const html = await buildGallery();
  const target = join(root, 'index.html');
  if (process.argv.includes('--check')) {
    const current = (await exists(target)) ? await readFile(target, 'utf8') : '';
    if (current !== html) {
      console.error('index.html is out of date. Run "npm run build" and commit the result.');
      process.exit(1);
    }
    console.log('index.html is up to date.');
    return;
  }
  await writeFile(target, html);
  console.log('Wrote index.html');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
