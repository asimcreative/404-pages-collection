# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## 1.0.0 - 2026-12-16

### Added

- Twelve self-contained 404 pages: Glitch, Lost in Space, Terminal, Minimal Typographic, Unplugged, Retro Game, You Are Lost, Developer, Bouncy, Gradient, Search and Bilingual Urdu and English.
- Gallery at the repository root with live previews, tag filters and Copy HTML, Copy CSS, Copy JS and Copy single file buttons.
- `scripts/build.mjs` to build the gallery from `collection.json`, `gallery/template.html` and the page folders, with a `--check` mode.
- Zero-dependency preview server (`npm start`).
- Tests for page structure, accessibility basics, unique ids, external requests and the built gallery, plus html-validate for every page.
