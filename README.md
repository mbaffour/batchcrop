# BatchCrop ✂

A fast, offline-first batch image cropping tool that runs entirely in the browser — no uploads, no installs, no subscriptions.

**[Live Demo →](https://mbaffour.github.io/batchcrop)**

v1.2.0

---

## What it does

BatchCrop lets you define a single crop region and apply it across dozens of images in seconds. Every operation runs locally in your browser — your images never leave your machine, and exports are re-encoded through a `<canvas>`, which strips EXIF/GPS metadata from the original files as a side effect.

## Features

- **5 crop shapes** — Rectangle, Rounded Rectangle, Ellipse, Triangle, Diamond
- **Draw to define** — drag on the canvas to set the crop region interactively
- **Corner resize handles** — drag any corner to resize the crop box after placing it
- **Aspect ratio lock** — lock W:H ratio so resizing stays proportional, including when dragging a corner handle
- **Live crop preview** — see exactly what will export before downloading; non-rectangular shapes preview a checkerboard for transparency (PNG/WebP/SVG) or the actual background matte color for JPEG, since JPEG has no alpha channel
- **Per-image single export** — save any individual image directly with the **↓ Save Crop** button
- **Batch ZIP export** — export all positioned images as a ZIP in PNG, JPEG, WebP, or SVG, with automatic de-duplication if two labels would otherwise collide
- **High-quality output** — exports at native image resolution with `imageSmoothingQuality: high`
- **Copy position to all** — apply one image's crop coordinates to every other image (clamped per-image, with a warning if an image is smaller than the crop)
- **Editable labels** — name each image; labels become the exported filename. Letters of any alphabet and symbols such as `+` and `°` are kept (ΔlacZ stays ΔlacZ)
- **crops.csv** in every ZIP — source file, position, size, shape, format and whether the image was padded
- **Works on a phone** — pointer and touch input, sidebar below the canvas on narrow screens
- **Keyboard support** — `[` / `]` to cycle images, arrow keys to nudge 1 px, `Shift+Arrow` for 10 px, `Escape` to clear, `Enter` (or the **⌖ Place** button) to place a sized-but-unplaced crop centered on the image so the whole flow is reachable without a mouse

## How to use

1. Open `index.html` in any modern browser (or clone the repo — `vendor/jszip.min.js` is required and is included in the repo)
2. Drop images onto the canvas or click **+ Add Images**
3. Drag on the canvas to define your crop region (or type W × H and click **Apply** — oversized values are clamped to the image and a hard size ceiling)
4. Drag the crop box to reposition — drag corners to resize (respects the aspect-ratio lock)
5. Click **↓ Save Crop** to download the current image, or **Export ZIP** to batch-export all

## What it does *not* do

- **Not for intensity measurement.** Exports are 8-bit, re-encoded through the browser: 16-bit images lose depth, and pixel-size/DPI and other metadata are dropped. Quantify gels, blots and micrographs from the original files.
- TIFF cannot be opened by most browsers; convert to PNG first. WebP export is disabled where the browser cannot write it (Safari).

- SVG export is a raster crop wrapped in an SVG container, not true vector art — the source was always a photo, so there was never vector geometry to preserve. It embeds only the cropped, already-metadata-stripped pixels.
- JPEG export of a non-rectangular shape needs an opaque background (JPEG has no transparency); pick a background color or use PNG/WebP if you want the cut-out to stay transparent.
- There's no undo history and no persistence between page loads — reload and you start over.

## Tech

Vanilla HTML, CSS, and JavaScript. No frameworks. No build step.

- Canvas 2D API for rendering and export
- `FileReader` API for local image loading
- `canvas.toBlob()` for quality-preserving exports (including inside the ZIP path — nothing is buffered as base64)
- [JSZip](https://stuk.github.io/jszip/) — **vendored** at `vendor/jszip.min.js`, not loaded from a CDN
- System monospace font stack (no webfont, no external network requests of any kind — enforced by the page's Content-Security-Policy)

## Tests

`npm test` (or `node --test`) runs the suite in `tests/`: pure-logic checks against the actual shipped `index.html` source, plus a headless-Chrome harness (`tests/harness.html`) and `tests/harness-ui.html`, which drive the real app with synthetic images (`CHROME_PATH` sets the browser). See `AUDIT-2026-09.md` for what each test covers.

## License

MIT — see `LICENSE`.
