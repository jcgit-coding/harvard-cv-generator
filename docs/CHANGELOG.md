# Changelog

All notable changes to **Harvard CV Generator** are documented in this file.

## [v2.0.1] - 2026-12-28

### Fixed
- Active sidebar navigation contrast when hovered or focused (kept white text on dark background).
- Prevented default phone country code (`+57`) from rendering alone in blank PDF headers when no phone number is set.
- Adjusted column widths, title sizing, and `Saved locally` wrapping to eliminate header truncation at `1280px` viewports.
- Added `title` and `aria-label` accessibility attributes to the phone lock button.

## [v2.0.0] - 2026-12-28

### Added
- Modular client-side architecture split into `index.html`, `styles.css`, `pdf-generator.js`, and `app.js`.
- **Projects & Portfolio** section with bilingual fields, URL, period, and bullet highlights.
- **Certifications** and **Publications** fields in *Skills & More*.
- **Present / Actual** checkbox toggles for Experience and Education.
- Optional **90-day experience filter** toggle for PDF export.
- Card reordering controls (`↑` / `↓`) for Experience, Projects, and Education.
- Automatic `localStorage` persistence with *Saved locally* indicator.
- **Drag & Drop** `.json` loading anywhere on the window.
- Live **page-count badge** (`1 page` / `2 pages`) and density toggle (**10pt** compact / **11pt** standard).
- Generic **Load Sample** and **Clear All** actions.
- Global **Lock All / Unlock All** controls and toast notifications replacing `alert()`.

### Changed
- Orphan-heading guard in PDF rendering to prevent section titles from being stranded at the bottom of a page.
- Clean left-aligned wrapping for Skills lines (`Category: items`).
- Automatic 2-line centered contact header when GitHub/Portfolio links are present.

## [v1.1.0] - 2026-09-23

### Added
- UI version badge (`v1.1`).
- Automatic JSON download alongside PDF export.

## [v1.0.0] - 2026-09-23

### Added
- Initial standalone single-file HTML Harvard CV generator with bilingual ES/EN support and jsPDF export.
