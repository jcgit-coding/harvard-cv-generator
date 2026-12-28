# Harvard CV Generator (v2.0)

A free, privacy-first, bilingual (Spanish / English) Harvard-style CV generator built with pure **HTML, CSS, and JavaScript**. Runs 100% in your browser — **no backend, no accounts, no private data stored on any server.**

## Features

- **100% Client-Side & Private:** Edit locally, autosave to your browser's `localStorage`, and export/import your own `.json` file (including **Drag & Drop** anywhere on the window).
- **Bilingual (ES / EN):** Maintain Spanish and English versions side by side and export either or both PDFs in one click.
- **Complete Harvard Sections:** Profile (with LinkedIn, GitHub, Portfolio), Summary, Experience (with *Present* toggle and optional 90-day filter), **Projects & Portfolio**, Education, Skills, Languages, Certifications, and Publications.
- **Experience Calculator:** Automatically calculates total days, months, and years across your roles.
- **Modern UX:**
  - Live PDF preview with **page-count badge** (`1 page` / `2 pages`).
  - Density toggle: **10 pt (Compact 1-Page)** or **11 pt (Standard)**.
  - Reorder cards (`↑` / `↓`), consistent **Lock/Unlock** per field, per card, or globally.
  - Generic **Load Sample** button to preview the layout instantly.

## How to Use

1. Open [index.html](index.html) directly in any modern browser, or visit the live site:
   [https://jcgit-coding.github.io/harvard-cv-generator/](https://jcgit-coding.github.io/harvard-cv-generator/)
2. Load an existing `cv_data.json` (click **Load** or drag & drop it) or click **Load Sample**.
3. Edit your sections and watch the live preview update automatically.
4. Click **Save** to back up your `cv_data.json` and **ES / EN / Download BOTH** to export PDFs.

## Files

- `index.html` — Layout and UI shell
- `styles.css` — Custom styling, drag & drop overlay, toast notifications
- `pdf-generator.js` — Modular jsPDF Harvard layout engine
- `app.js` — State management, `localStorage` persistence, locking, reordering

## Documentation

- [Architecture & Data Schema](docs/ARCHITECTURE.md)
- [Changelog](docs/CHANGELOG.md)

## License

MIT License
