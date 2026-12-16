// Small, dependency-free helpers shared by the test files.
// The markup in this repository is hand-written and regular, so careful
// regular expressions are enough here; html-validate covers the full syntax.

import { readFile, readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const read = (...parts) => readFile(join(root, ...parts), 'utf8');
export const exists = (...parts) => access(join(root, ...parts)).then(() => true, () => false);

export async function manifest() {
  return JSON.parse(await read('collection.json'));
}

export async function pageFolders() {
  const entries = await readdir(join(root, 'pages'), { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

/** Remove comments, scripts, styles and JSON blobs so we only inspect markup. */
export function markupOnly(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (tag) => tag.replace(/>[\s\S]*<\/script>/i, '></script>'))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style></style>');
}

/** Every opening tag as { name, attrs, raw, index }. */
export function tags(html, name) {
  const pattern = new RegExp(`<(${name})(\\s[^>]*)?>`, 'gi');
  return [...markupOnly(html).matchAll(pattern)].map((match) => ({
    name: match[1].toLowerCase(),
    raw: match[0],
    attrs: attributes(match[2] || ''),
    index: match.index,
  }));
}

export function attributes(text) {
  const attrs = {};
  for (const match of text.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return attrs;
}

/** Inner HTML of every <name>…</name> element (non-nested elements only). */
export function elements(html, name) {
  const pattern = new RegExp(`<${name}(\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'gi');
  return [...markupOnly(html).matchAll(pattern)].map((match) => ({
    attrs: attributes(match[1] || ''),
    inner: match[2],
  }));
}

/** Rough accessible text: drops aria-hidden spans and SVGs, keeps visually hidden text. */
export function accessibleText(inner) {
  return inner
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, '')
    .replace(/<span[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const REMOTE = /^\s*(https?:)?\/\//i;

/** Resource URLs a browser would fetch on its own (links the user clicks are fine). */
export function externalResources(html) {
  const found = [];
  const resourceTags = 'link|script|img|iframe|source|video|audio|embed|object|track|use|image|input';
  for (const tag of tags(html, resourceTags)) {
    if (tag.name === 'link' && /canonical|alternate|author|me/.test(tag.attrs.rel || '')) continue;
    for (const key of ['src', 'href', 'xlink:href', 'srcset', 'data', 'poster']) {
      const value = tag.attrs[key];
      if (value && value.split(',').some((part) => REMOTE.test(part))) found.push(`${tag.name}[${key}]=${value}`);
    }
  }
  for (const match of markupOnly(html).matchAll(/style="([^"]*)"/gi)) {
    found.push(...externalInCss(match[1]));
  }
  return found;
}

export function externalInCss(css) {
  const found = [];
  if (/@import\b/i.test(css)) found.push('@import');
  for (const match of css.matchAll(/url\(\s*(['"]?)([^)'"]*)\1\s*\)/gi)) {
    if (REMOTE.test(match[2])) found.push(`url(${match[2]})`);
  }
  return found;
}

export function externalInJs(js) {
  const found = [];
  if (/\bfetch\s*\(/.test(js)) found.push('fetch()');
  if (/XMLHttpRequest|WebSocket|EventSource|sendBeacon/.test(js)) found.push('network API');
  if (/\bimport\s*\(/.test(js)) found.push('dynamic import');
  for (const match of js.matchAll(/(['"`])(https?:)?\/\/[^'"`\s]+\1/g)) found.push(match[0]);
  return found;
}

export function duplicateIds(html) {
  const seen = new Map();
  for (const tag of tags(html, '[a-zA-Z][a-zA-Z0-9-]*')) {
    const id = tag.attrs.id;
    if (id !== undefined) seen.set(id, (seen.get(id) || 0) + 1);
  }
  return [...seen].filter(([, count]) => count > 1).map(([id]) => id);
}

export function idsIn(html) {
  return new Set(tags(html, '[a-zA-Z][a-zA-Z0-9-]*').map((tag) => tag.attrs.id).filter(Boolean));
}

/** Problems with images, SVGs, links, buttons and form fields. */
export function accessibilityProblems(html) {
  const problems = [];
  const ids = idsIn(html);
  const clean = markupOnly(html);

  for (const img of tags(html, 'img')) {
    if (!('alt' in img.attrs)) problems.push(`<img> without alt: ${img.raw}`);
  }

  for (const match of clean.matchAll(/<svg(\s[^>]*)?>([\s\S]*?)<\/svg>/gi)) {
    const attrs = attributes(match[1] || '');
    if (attrs['aria-hidden'] === 'true') continue;
    const labelledBy = (attrs['aria-labelledby'] || '').split(/\s+/).filter(Boolean);
    const named = attrs['aria-label'] || (labelledBy.length && labelledBy.every((id) => ids.has(id))) || /<title>[^<]+<\/title>/.test(match[2]);
    if (attrs.role !== 'img' || !named) problems.push(`<svg> must be aria-hidden="true" or role="img" with a name: ${match[0].slice(0, 80)}`);
  }

  for (const name of ['a', 'button']) {
    for (const element of elements(html, name)) {
      const label = element.attrs['aria-label'] || accessibleText(element.inner);
      if (!label) problems.push(`<${name}> without an accessible name: ${element.inner.slice(0, 80)}`);
    }
  }

  const labelled = new Set(tags(html, 'label').map((label) => label.attrs.for).filter(Boolean));
  for (const field of tags(html, 'input|select|textarea')) {
    if (['hidden', 'submit', 'button', 'reset', 'image'].includes(field.attrs.type)) continue;
    if (!(labelled.has(field.attrs.id) || field.attrs['aria-label'] || field.attrs['aria-labelledby'])) {
      problems.push(`form field without a label: ${field.raw}`);
    }
  }
  return problems;
}
