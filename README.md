# BatchCrop ✂

A fast, offline-first batch image cropping tool that runs entirely in the browser — no uploads, no installs, no subscriptions.

**[Live Demo →](https://mbaffour.github.io/batchcrop)**

---

## What it does

BatchCrop lets you define a single crop region and apply it across dozens of images in seconds. Every operation runs locally in your browser — your images never leave your machine.

## Features

- **5 crop shapes** — Rectangle, Rounded Rectangle, Ellipse, Triangle, Diamond
- **Draw to define** — drag on the canvas to set the crop region interactively
- **Corner resize handles** — drag any corner to resize the crop box after placing it
- **Aspect ratio lock** — lock W:H ratio so resizing stays proportional
- **Live crop preview** — see exactly what will export before downloading, with checkered background for transparent shapes
- **Per-image single export** — save any individual image directly with the **↓ Save Crop** button
- **Batch ZIP export** — export all positioned images as a ZIP in PNG, JPEG, or WebP
- **High-quality output** — exports at native image resolution with `imageSmoothingQuality: high`
- **Copy position to all** — apply one image's crop coordinates to every other image (clamped per-image)
- **Editable labels** — name each image; labels become the exported filename
- **Keyboard navigation** — `[` / `]` to cycle images, arrow keys to nudge 1 px, `Shift+Arrow` for 10 px, `Escape` to clear

## How to use

1. Open `index.html` in any modern browser
2. Drop images onto the canvas or click **+ Add Images**
3. Drag on the canvas to define your crop region (or type W × H and click **Apply**)
4. Drag the crop box to reposition — drag corners to resize
5. Click **↓ Save Crop** to download the current image, or **Export ZIP** to batch-export all

## Tech

Vanilla HTML, CSS, and JavaScript. No frameworks. No build step. One file.

- Canvas 2D API for rendering and export
- `URL.createObjectURL` for local image loading (no base64 copies in memory)
- `canvas.toBlob()` for quality-preserving single **and** batch exports
- [JSZip](https://stuk.github.io/jszip/) **vendored locally** (`lib/jszip.min.js`) for batch ZIP export — no CDN dependency
- Service worker + web app manifest precache the app so it installs and works fully offline
- JetBrains Mono font via Google Fonts (falls back to system monospace offline)

## License

MIT
