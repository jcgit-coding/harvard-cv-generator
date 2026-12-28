# Architecture & Data Schema

## Overview

**Harvard CV Generator** is a 100% client-side web application (HTML, CSS, JavaScript) designed to create ATS-friendly bilingual (Spanish / English) Harvard-style PDF resumes with **zero backend** and **zero server-side storage**.

- Works both via local `file://` double-click and on static hosting (GitHub Pages).
- All personal data stays strictly in the user's browser (`localStorage`) and user-exported `.json` files.

## File Structure

| File | Responsibility |
|---|---|
| `index.html` | Semantic layout shell, sidebar navigation, drag & drop overlay, live preview container, CDN links (Tailwind, Lucide, jsPDF, Inter). |
| `styles.css` | Custom scrollbars, focus states, active navigation contrast rules, card elevation, drag-and-drop overlay, and toast animations. |
| `pdf-generator.js` | Modular jsPDF engine (`window.buildHarvardPdf(cvData, lang, options)`). Handles typography density modes, bilingual labels, date formatting, orphan-heading guard, and clean wrapping. |
| `app.js` | Application state, `localStorage` autosave, JSON import/export (including Drag & Drop), consistent lock/unlock system, card reordering, experience duration calculator, and toast notifications. |

## `cv_data.json` Schema

All bilingual fields accept either a plain string or `{ "es": "...", "en": "..." }`.

```json
{
  "nombre": "Full Name",
  "contacto": {
    "telefono_codigo": "+1",
    "telefono": "555 019-2834",
    "direccion": { "es": "Ciudad, País", "en": "City, Country" },
    "email": "name@example.com",
    "linkedin": "linkedin.com/in/example",
    "github": "github.com/example",
    "portfolio": "example.dev"
  },
  "resumen": { "es": "...", "en": "..." },
  "educacion": [
    {
      "institucion": { "es": "...", "en": "..." },
      "lugar": { "es": "...", "en": "..." },
      "titulo": { "es": "...", "en": "..." },
      "fecha_inicio": "YYYY-MM-DD",
      "fecha_fin": "YYYY-MM-DD",
      "es_presente": false,
      "detalles": { "es": "one bullet per line", "en": "one bullet per line" }
    }
  ],
  "experiencia": [
    {
      "empresa": { "es": "...", "en": "..." },
      "lugar": { "es": "...", "en": "..." },
      "puesto": { "es": "...", "en": "..." },
      "fecha_inicio": "YYYY-MM-DD",
      "fecha_fin": "YYYY-MM-DD",
      "es_presente": false,
      "logros": { "es": "one bullet per line", "en": "one bullet per line" }
    }
  ],
  "proyectos": [
    {
      "nombre": { "es": "...", "en": "..." },
      "tecnologias": { "es": "...", "en": "..." },
      "url": "optional-url",
      "fecha": { "es": "2024 - Presente", "en": "2024 - Present" },
      "logros": { "es": "one bullet per line", "en": "one bullet per line" }
    }
  ],
  "habilidades": { "es": "Category: items\n...", "en": "Category: items\n..." },
  "idiomas": { "es": "...", "en": "..." },
  "certificaciones": { "es": "one per line", "en": "one per line" },
  "publicaciones": { "es": "one per line", "en": "one per line" },
  "_locks": { "field_or_card_id": true }
}
```

## PDF Layout Rules (`pdf-generator.js`)

- **Density Modes:**
  - **Compact (`10pt`, default):** balanced 1-page margins (`10.0 mm` sides, `9.5 mm` top, `7.0 mm` bottom) and compact line heights.
  - **Standard (`11pt`):** Harvard DOCX-aligned margins (`10.6 mm` sides, `12.7 mm` top, `8.0 mm` bottom) and larger line heights.
- **Contact Header:** Automatically splits onto 2 centered lines when links exceed single-line width. Country code is omitted when the phone number is empty.
- **Orphan-Heading Guard:** Each section heading reserves at least `18 mm` below it before drawing; otherwise it moves cleanly to the next page.
- **90-Day Experience Filter:** Optional UI toggle (off by default) to hide short roles (< 90 days) in the exported PDF while keeping them in JSON and the Experience Calculator.
- **Skills Formatting:** `Category: item1, item2` renders the label in **bold** and wraps cleanly back to the left margin (avoiding narrow hanging-indent orphan words).
- **Page Count Feedback:** `buildHarvardPdf()` returns `{ doc, pageCount }`, powering the live `1 page` / `2 pages` badge in the preview header.
