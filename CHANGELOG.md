# Changelog

## v1.2.1 — 2026-12-24

Fixes found on review of 1.2.0, before it was released.

- Numbers change: with the aspect lock on, dragging a corner keeps the ratio the drag started with. It was recomputed from the rounded size at every move, so a 200x130 crop (ratio 1.538) shrunk and grown again in one drag came out 280x185 (1.514); it is now 280x182 (1.538).
- The picture is drawn at the right size when the window moves to a screen with another pixel ratio (1.2.0 could draw it at twice the size until the window was resized).
- `crops.csv`: a file name starting with `-` gets a leading apostrophe, as names starting with `=`, `+` and `@` do, so a spreadsheet does not read it as a formula.

## v1.2.0 — 2026-12-24

### Fixed
- Numbers change: a crop drawn from the margin is clamped to the image. A drag from (-15,-12) to (200,150) used to give a 215x162 crop with 13.9% empty pixels; it is now 200x150.
- Numbers change: dragging a resize handle past the image edge no longer moves the anchored corner (a corner at x=200 used to slide to x=182).
- Numbers change: images smaller than the crop are reported in the export message and on their cards, and JPEG padding uses the background colour instead of black.
- The kept area is now bright and the discarded area dimmed (it was the other way round).
- Image cards are no longer squashed (the Save button disappeared from 3 images on).
- Images load in natural name order instead of decode order.
- File names keep letters of any alphabet and symbols (ΔlacZ no longer becomes _lacZ); names differing only in case no longer overwrite each other.
- Releasing outside the canvas finishes a resize; removing a card keeps the selection; edits made during a ZIP export do not change it.
- WebP is disabled where the browser would write PNG data into a .webp file.
- "Add Images" is reachable by keyboard; phone and touch use works; sharp canvas on Retina screens.

### Added
- `crops.csv` in every ZIP; notices for 16-bit PNG and TIFF; README limits.
- Browser tests driven through the DevTools protocol in real time.

### Changed
- Blog page uses system fonts with a CSP; JSZip claims corrected.

## v1.1.0 — 2026-09 audit fixes

Fixes from a supervisor-approved privacy/correctness audit (`AUDIT-2026-09.md`).

### Privacy (P0)

- **SVG export no longer embeds the original file.** It previously shipped the entire source image (full pixels outside the crop, plus EXIF/GPS metadata) as a base64 data URL with a cosmetic `clip-path`; anyone opening the exported `.svg` in a text editor could recover the untouched original. It now rasterises the crop through the same `cropCanvas()` used by PNG/JPEG/WebP (which already re-encodes and strips metadata) and embeds only that.

### Correctness (P1)

- JPEG export of a non-rectangular shape (ellipse/triangle/diamond) no longer fills the transparent cut-out with opaque black. A background/matte color (default white, user-selectable) is composited in before the shape clip, and the live preview shows the same matte instead of a checkerboard for JPEG.
- Crop width/height is now clamped to the active image's dimensions and a 16384px hard ceiling, with a toast when clamping occurs. Previously an oversized crop silently produced zero-byte images in ZIP exports and an uncaught error on single exports.
- ZIP filenames are de-duplicated (`name_2`, `name_3`, …) instead of silently overwriting each other when two labels are equal or sanitise to the same string.
- ZIP export now streams `canvas.toBlob()` results directly into JSZip instead of buffering base64 strings, yields to the UI thread between images (so the tab doesn't freeze and the "Exporting… n/total" counter actually updates), and only pays for DEFLATE compression on SVG (text) — raster formats are already compressed, so they're stored uncompressed.

### Correctness (P2)

- Aspect-ratio lock is now honoured when resizing by dragging a corner handle, not just via the W/H inputs or the initial draw-to-define gesture.
- "Copy position to all" now warns when a target image is smaller than the crop (it will be padded) instead of doing so silently.
- Downloads (single image, single SVG, and the ZIP) now append the link element to the document before clicking and delay `revokeObjectURL` by 30 seconds, instead of revoking immediately — the previous code raced the download in Firefox/Safari.
- Keyboard-only users can now place a crop: an **⌖ Place** button (and `Enter`) centers a sized-but-unplaced crop on the image, unblocking the arrow-key nudge → export flow that previously required a mouse `mousedown` to ever begin.
- Removed the Google Fonts request (JetBrains Mono) in favor of a system monospace stack, and added a `Content-Security-Policy` meta tag (`default-src 'none'`, network effectively blocked) so the "offline-first" claim is enforced, not just asserted. README corrected to say JSZip is vendored, not CDN-loaded.

### Performance (P3)

- The canvas redraw loop no longer runs a full-resolution redraw unconditionally on every animation frame. It now redraws only while actively drawing/dragging/resizing a crop box (for the marching-ants animation); every other state change (Apply, Escape, shape/format/border toggles, arrow nudges, etc.) triggers its own explicit redraw instead. (Fixed during review: the three `mouseup` handlers that *finish* a draw/resize/drag clear those same flags, so without an explicit `redraw()` there the canvas would freeze on the last in-progress frame — or show nothing — right as the mouse button was released.)

### Accessibility / housekeeping (P3)

- Added `aria-label`s across the header controls, border/export panels, and the per-image sidebar cards (label input, save button, remove button).
- Added a version string (`v1.1.0`) to the footer and this CHANGELOG.
- Added `tests/` (see `AUDIT-2026-09.md` for coverage) and `package.json` (`npm test`).

See `AUDIT-2026-09.md` for the full finding-by-finding disposition, including what was deferred and why.
