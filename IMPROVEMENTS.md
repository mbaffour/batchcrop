# Improvements

This document summarizes the changes made in the `claude/tool-improvements` branch.

## Fixes

- **True offline-first support.** The `README` claimed the tool was "offline-first",
  but JSZip was loaded from the Cloudflare CDN and there was no service worker or
  manifest — so batch ZIP export broke offline or during a CDN outage. Fixed by:
  - Vendoring JSZip 3.10.1 locally at `lib/jszip.min.js` and referencing it locally
    (`index.html`, `<script src="lib/jszip.min.js">`).
  - Adding a service worker (`sw.js`) that precaches the app shell (`index.html`,
    `lib/jszip.min.js`, `manifest.webmanifest`, `icon.svg`) and serves cache-first,
    so the app — including ZIP export — works fully offline.
  - Adding a web app manifest (`manifest.webmanifest`) and app icon (`icon.svg`).

- **Non-blocking batch export.** `doExport()` previously called
  `canvas.toDataURL()` synchronously in a loop, blocking the main thread for large
  batches. It now uses the async `canvas.toBlob()` and zips all crops in parallel
  via `Promise.all`. Output is byte-identical; only the encoding path changed.

- **Lower memory footprint.** Images were loaded with `FileReader.readAsDataURL`
  (a full base64 copy) and each thumbnail re-used that base64 string, duplicating
  the data. Source images now use `URL.createObjectURL(file)`; thumbnails share the
  same object URL, and the URL is revoked on per-image remove and on "Clear".
  Because SVG export needs a self-contained image, a `data:` URL is generated
  on demand (and cached per image) only when exporting SVG.

- **Installability metadata.** Added `theme-color`, `apple-touch-icon`, and
  `apple-mobile-web-app-*` meta tags plus the manifest link to `index.html`'s
  `<head>`, so the app is installable as a PWA.

- **Docs accuracy.** Updated `README.md` and `blog.html` to reflect the vendored
  (non-CDN) JSZip, object-URL loading, and offline support.

## New features

- **Place All** (header button, `#placeAllBtn`): centers the current crop box on
  every loaded image in one click, clamped to each image's bounds — a fast way to
  batch-position before export.

- **Clear** (header button, `#clearAllBtn`): removes all images at once and revokes
  their object URLs, complementing the existing per-image remove and the "Reset"
  button (which only clears crop positions).

> Note: several items from the original "nice to have" list were **already present**
> in the current codebase and were left unchanged: the output format selector
> (PNG / JPEG / WebP, plus SVG), the quality slider for lossy formats, the filename
> prefix control, and per-image remove. The two new buttons above extend that set
> without altering existing behavior.

## License

Added a standard MIT `LICENSE` (Copyright (c) 2026 Michael Baffour Awuah). The
repository previously had no license file.
