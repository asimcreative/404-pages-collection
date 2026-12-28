# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased

### Security

- The local preview server (`npm start`, `scripts/serve.mjs`) served hidden files such as `/.git/config` and `/.git/HEAD`, also when the dot was hidden behind an encoded backslash (`/%5C.git%5Cconfig`). Any path with a segment that starts with a dot now gets 404. The server already listened on 127.0.0.1 only, so this was reachable from the same machine, not the network.

## 1.0.1 - 2026-12-21

### Fixed

- Terminal page: `back` printed "Going back..." and then did nothing when the 404 was opened in a new tab or from a bookmark; it now says there is no previous page and suggests `cd ~`. `cd` with any other path (such as `cd ..`) answered "command not found: cd" right after `help` listed `cd`; it now answers "no such file or directory".
- Gallery: the tag filters told screen readers "Showing 1 pages tagged rtl" for a tag with a single page. It now says "1 page". The filters are covered by tests.
- Search and Terminal pages: the text field had no visible focus in Windows high contrast mode, because its outline was removed and high contrast mode drops the box-shadow drawn in its place. A transparent outline, which that mode paints, is kept instead. A test stops pages from removing outlines.

## 1.0.0 - 2026-12-16

### Added

- Twelve self-contained 404 pages: Glitch, Lost in Space, Terminal, Minimal Typographic, Unplugged, Retro Game, You Are Lost, Developer, Bouncy, Gradient, Search and Bilingual Urdu and English.
- Gallery at the repository root with live previews, tag filters and Copy HTML, Copy CSS, Copy JS and Copy single file buttons.
- `scripts/build.mjs` to build the gallery from `collection.json`, `gallery/template.html` and the page folders, with a `--check` mode.
- Zero-dependency preview server (`npm start`).
- Tests for page structure, accessibility basics, unique ids, external requests and the built gallery, plus html-validate for every page.
