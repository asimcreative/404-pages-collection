# 404 Pages Collection

**Twelve creative, accessible 404 error pages in plain HTML and modern CSS. Copy one, point the home link at your site, done.**

[![License: MIT](https://img.shields.io/badge/license-MIT-c42f37.svg)](LICENSE)
![Pages: 12](https://img.shields.io/badge/pages-12-1d1a22.svg)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-1f8a4c.svg)
[![CI](https://github.com/asimcreative/404-pages-collection/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/404-pages-collection/actions/workflows/ci.yml)

**Live demo:** https://asimcreative.github.io/404-pages-collection/

Every page is a self-contained folder with an `index.html` and a `style.css` (plus a small `script.js` for the terminal page). No frameworks, no CDN, no web fonts, no tracking and no external requests of any kind. All illustrations are inline SVG or pure CSS.

## The pages

| # | Page | Style | JavaScript |
|---|------|-------|------------|
| 01 | [Glitch](https://asimcreative.github.io/404-pages-collection/pages/glitch/) | RGB split, CRT scanlines, monospace | No |
| 02 | [Lost in Space](https://asimcreative.github.io/404-pages-collection/pages/lost-in-space/) | Waving astronaut, ringed planet, star field | No |
| 03 | [Terminal](https://asimcreative.github.io/404-pages-collection/pages/terminal/) | Typed request log with `help`, `ls`, `whoami`, `clear` and `cd ~` | Yes |
| 04 | [Minimal Typographic](https://asimcreative.github.io/404-pages-collection/pages/minimal-type/) | Editorial serif, paper and ink, automatic dark mode | No |
| 05 | [Unplugged](https://asimcreative.github.io/404-pages-collection/pages/unplugged/) | Animated SVG plug, socket and sparks | No |
| 06 | [Retro Game](https://asimcreative.github.io/404-pages-collection/pages/retro-game/) | Pixel-art HUD, characters and press start | No |
| 07 | [You Are Lost](https://asimcreative.github.io/404-pages-collection/pages/you-are-lost/) | SVG city map, marching route, navigation card | No |
| 08 | [Developer](https://asimcreative.github.io/404-pages-collection/pages/developer/) | Code editor with JSON error and stack trace | No |
| 09 | [Bouncy](https://asimcreative.github.io/404-pages-collection/pages/bouncy/) | Squash-and-stretch digits, a zero with a face | No |
| 10 | [Gradient](https://asimcreative.github.io/404-pages-collection/pages/gradient/) | Animated mesh gradient and frosted glass | No |
| 11 | [Search](https://asimcreative.github.io/404-pages-collection/pages/search/) | Magnifier illustration and a labelled search form | No |
| 12 | [Bilingual Urdu and English](https://asimcreative.github.io/404-pages-collection/pages/bilingual-urdu/) | Side-by-side LTR and RTL text, geometric pattern | No |

## What every page includes

- A single `<h1>` that announces the error to screen readers, even when the big number is decorative.
- A clear link back to the home page, with a comment above it showing where to change the URL.
- Visible `:focus-visible` styles and colour contrast that meets WCAG AA for text.
- `@media (prefers-reduced-motion: reduce)` that switches every animation off.
- `<meta name="robots" content="noindex">` so search engines do not index the error page itself.
- Responsive layouts checked at 390 px and 1280 px wide.

## How to use

### Option 1: copy from the gallery

Open the [live gallery](https://asimcreative.github.io/404-pages-collection/) and use the buttons on any card:

- **Copy single file** gives you one HTML file with the CSS (and JavaScript) inlined. This is the easiest choice for a real server 404 page.
- **Copy HTML**, **Copy CSS** and **Copy JS** give you the separate files exactly as they are in this repository.

### Option 2: copy the folder

Copy `pages/<name>/` into your project and rename `index.html` to `404.html` if your host expects that name.

### Then change the home link

The demo pages link to `../../` so they work inside this repository. Change it to `/` or your full home page URL:

```html
<!-- Point this link at your home page, for example href="/" -->
<a class="button" href="/">Take me home</a>
```

The terminal page reads the same link for its `cd ~` command, and the search page also has a form `action` to point at your search URL.

> **Tip:** a 404 page can be served from any URL depth, such as `/blog/old/post`. A relative `href="style.css"` would then break, so either use the single-file copy or change the paths to root-relative ones, for example `/404/style.css`.

### Tell your server about it

**GitHub Pages:** add `404.html` to the root of the published branch or folder. It is used automatically.

**Netlify:** add `404.html` to your publish directory. It is used automatically.

**Apache** (`.htaccess` or the virtual host):

```apache
ErrorDocument 404 /404.html
```

**Nginx:**

```nginx
error_page 404 /404.html;
location = /404.html {
    internal;
}
```

**Vercel and most static hosts:** a `404.html` in the output folder is picked up automatically.

## Local development

You need Node.js 22.22+ or 24.8+ for the build and tests (CI runs them on Node 22 and 24). Nothing is needed to view the pages themselves; they work straight from disk.

```bash
npm install     # installs html-validate for the tests
npm start       # preview server on http://127.0.0.1:8080/
npm run build   # rebuild index.html after changing a page, the template or collection.json
npm test        # validate the HTML, check the gallery is up to date, run the tests
```

The gallery `index.html` is built by `scripts/build.mjs` from `gallery/template.html`, `collection.json` and the files in `pages/`. It embeds every page's source so the copy buttons work on GitHub Pages and from `file://` alike. Edit the sources and run `npm run build`; do not edit `index.html` by hand.

The tests check that every page:

- is listed in `collection.json` and has both `index.html` and `style.css`,
- has `lang`, a title, a meta description, a viewport tag, one `<main>` and an `<h1>` that mentions the error,
- has a home link and a comment explaining it,
- makes no external requests (HTML, CSS and JavaScript are all scanned),
- uses unique ids, gives every image `alt`, hides decorative SVGs, names every link, button and form field,
- has focus styles and a reduced-motion fallback when it animates.

## Browser support

The pages use modern CSS that works in the current versions of Chrome, Edge, Firefox and Safari (desktop and mobile): custom properties, grid, `clamp()`, `inset`, `aspect-ratio`, `dvh` units with a `vh` fallback and `backdrop-filter` (the gradient and map pages still look fine without it). Older browsers get a readable page with a working home link, just without some of the effects.

The Urdu page uses system fonts only. It looks best with a Nastaliq font such as Noto Nastaliq Urdu or Jameel Noori Nastaleeq installed and falls back to Naskh-style fonts that ship with Windows, macOS, Android and iOS.

## Contributing

New pages and fixes are welcome.

1. Fork the repository and create a branch.
2. Add a folder in `pages/` with `index.html` and `style.css` (and `script.js` only if the page really needs it). Keep it self-contained: no external fonts, images or scripts.
3. Add an entry to `collection.json`.
4. Run `npm run build` and `npm test`, and check the page at a phone width and a desktop width.
5. Open a pull request with a screenshot.

Please keep pages accessible: real text in the heading, a visible focus style, AA contrast and a reduced-motion fallback.

## License

[MIT](LICENSE) © 2026 Muhammad Asim Saleem. Use the pages in personal and commercial projects; a link back is appreciated but not required.

Built by [Muhammad Asim Saleem](https://www.asimsaleem.dev).
