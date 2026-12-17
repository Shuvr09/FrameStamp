# FrameStamp frontend architecture

## Current implementation

Vite serves `index.html`. `src/main.tsx` loads Tailwind through `src/index.css` and mounts React Router's `BrowserRouter` in Strict Mode. [App](../src/App.tsx) routes Home, About and unknown paths through a [shared layout](../src/components/SiteLayout.tsx). The layout owns the public header, footer, document titles and focus after navigation. The editor uses a separate full-height layout. Development also exposes [the showcase](../src/dev/Showcase.tsx) at `/design-system`. Production excludes the showcase module. Strict TypeScript checks the app, tooling, Vitest tests and Playwright tests.

The [sample comparison](../src/components/SamplePhoto.tsx) switches among three bundled images and toggles a text overlay using local React state. The workspace illustration is static markup with an accessible description. Neither accepts files or uses the editor rendering pipeline. [Asset credits](ASSETS.md) document licensing. GitHub links require a manually verified build setting. The app validates URL shape without a runtime GitHub request.

The [design system](DESIGN_SYSTEM.md) separates tokens from reusable UI. A small script in the document head reads the theme before paint. The picker updates the root attribute and persists only the theme string. Blocked storage leaves the current page usable.

## Editor workspace

[Editor](../src/pages/Editor.tsx) loads on demand, keeping the workspace and its stylesheet out of the initial landing page bundle. It owns the title, route focus, layout and temporary grid preference. The [editor components](../src/components/editor/) separate the toolbar, gallery, preview, watermark controls and export controls. A media-query subscription switches layouts only when a breakpoint changes.

- At 66rem and wider, both sidebars flank the preview. Sidebars scroll independently on shorter screens.
- From 46rem to under 66rem, the user can open either panel or collapse both to give the preview more space.
- Below 46rem, a bottom dock opens the same components in a native modal dialog. The sheet keeps its close button visible while content scrolls.

The toolbar, [controls](../src/components/editor/WatermarkControls.tsx) and preview consume the same [watermark session](../src/hooks/useWatermark.ts) above the responsive panels. Gallery rows do not rerender on every keystroke. Reset affects only the current mode and retains the chosen logo. Format, quality and the active export dialog survive layout changes.

### Watermark scope and history

Before and After belong to the active preview. The original view draws the cached, oriented source without a layer. It retains the measured edit and viewport for comparison. A new watermark draft or photo restores the edited view. This choice never enters history or export settings. Zoom uses fit as its baseline and follows newly chosen alignment presets. Manual pan persists through comparison.

The [watermark reducer](../src/state/watermarks.ts) holds one shared draft and a map of exceptions keyed by gallery ID. Each draft contains the active mode and independent text and logo settings. `settingsFor` resolves an exception first and otherwise returns the shared draft, including for new imports. **This photo only** starts an exception from the shared settings. Disabling it removes that exception. **Apply to all** promotes the active draft and clears exceptions in one reversible step.

Keep up to 50 undo steps. Each drag begins with a snapshot, updates current settings and commits once. Cancellation restores the snapshot and preserves redo. New edits clear redo. Removing photos prunes obsolete exceptions across history. Zoom, pan and gallery selection are independent. Snapshots hold immutable drafts and original logo File references. Only the active draft needs a decoded logo canvas. Undo or switching photos can require a fresh local decode.

### Local gallery

1. The file picker and editor drop target feed [useImageGallery](../src/hooks/useImageGallery.ts) above the responsive panels. New batches join one queue, limiting import to one decode and thumbnail job at a time. Cancel drops pending files and discards a late result. The next job waits for the current native operation to finish. Clearing or leaving the editor also stops the queue.
2. [Validation](../src/image-processing/validation.ts) checks the byte limit and JPEG, PNG or WebP signature. A declared image type must match. Missing and generic binary types rely on the signature and successful decoding. Each failure is reported locally without stopping other files.
3. [Import](../src/image-processing/importImage.ts) uses browser orientation via `createImageBitmap`, or `Image.decode()` with a temporary URL when that API is absent. A canvas creates a thumbnail blob with a longest side of at most 160 pixels. Each job releases its bitmap or fallback URL and resets its canvas even on failure.
4. [ImageItem](../src/types/ImageItem.ts) retains the unchanged File, name, validated MIME type, byte count, oriented dimensions, thumbnail and a session ID independent of the filename. The [gallery reducer](../src/state/gallery.ts) keeps the active ID separate from checkbox selection. Removing the active item activates the next surviving photo or the previous one at the end.
5. Each mounted [LocalImage](../src/components/editor/LocalImage.tsx) creates and revokes its own thumbnail URL. The active preview reads the original independently. No gallery data enters persistent storage or network requests.

## Where code belongs

| Path                                              | Responsibility                                                               | Boundary                                                                                                 |
| ------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/main.tsx` and `src/App.tsx`                  | Bootstrap React and compose the application                                  | Add providers or routing only when a screen needs them.                                                  |
| [src/pages/](../src/pages/)                       | Compose a screen, coordinate selection and arrange panels                    | Delegate drawing and encoding to the processing layer.                                                   |
| [src/components/](../src/components/)             | Render controls, gallery items, preview surfaces and status messages         | Accept typed props and callbacks. Keep transient UI details local.                                       |
| [src/styles/](../src/styles/)                     | Define semantic tokens and reusable CSS rules                                | Use tokens across both themes.                                                                           |
| [src/dev/](../src/dev/)                           | Exercise UI components in development                                        | Keep sample state and fixtures out of production.                                                        |
| [src/hooks/](../src/hooks/)                       | Connect React to browser events, asynchronous jobs and cleanup               | Adapt component lifecycles to processing functions. Keep math outside hooks.                             |
| [src/state/](../src/state/)                       | Share durable editor choices across the current session                      | Keep transitions predictable. Do not draw, start downloads or allocate bitmaps in reducers.              |
| [src/image-processing/](../src/image-processing/) | Decode files, compute layout, render Canvas output and encode copies         | No React imports, UI state reads or network requests. Isolate pure calculations from browser operations. |
| [src/types/](../src/types/)                       | Share domain contracts such as image dimensions and normalized placement     | Keep component props and private helper types beside their owners.                                       |
| [tests/](../tests/)                               | Verify behavior and hold small, safe fixtures when needed                    | Test observable results and failure paths. See [testing guidance](../tests/README.md).                   |
| [docs/](./)                                       | Maintain requirements, decisions, delivery order, progress and release notes | Update the relevant document when a decision changes.                                                    |

Pages compose components and hooks. Hooks can call processing functions and dispatch state transitions. Processing and state can depend on shared types. Neither depends on React components. A pure layout function should be callable from a test without mounting a page or creating a canvas.

## State ownership

- **Component state** holds local interaction details such as which panel is open and an in-progress drag.
- **Editor state** holds stable image IDs, references to immutable local files, oriented dimensions, selection, watermark settings and per-item status. Use IDs independent of filenames. Start at the nearest common parent. Move shared transitions to a reducer and add context only if several parts of the editor need it.
- **Resource owners** hold object URLs, decoded bitmaps and canvases for as long as consumers need them. A hook can own a preview surface. An export job owns its temporary resources. Avoid storing decoded pixels or base64 copies in React state.

Keep state in memory by default. V2 presets will require an explicit local save action, a deletion path and a decision about logo persistence. Source photos must stay out of preset storage.

## Watermark rendering pipeline

[Rendering models](../src/types/rendering.ts) define the settings. The [renderer](../src/image-processing/render.ts) runs in a browser document and has no React dependency. Pass the original validated gallery File to both entry points. The shared [decoder](../src/image-processing/decodeImage.ts) uses browser orientation once, including on the image-element fallback. Do not manually rotate EXIF-oriented pixels again.

1. **Prepare a preview.** `preparePreview(file, signal)` draws a clean source into a temporary canvas capped at 1600 pixels on its longest side without upscaling. The decode still requires memory for the original. The bitmap or fallback URL is released after the copy.
2. **Render a layer.** `WatermarkSettings` is a union distinguished by `kind`. The renderer measures shaped lines for text and computes a normalized aspect ratio for logos. Both pass through the same geometry, center translation, rotation and opacity. The mounted photo keeps the reduced source until replacement or unmount. Settings changes schedule a repaint on the next animation frame. An empty text draft, absent logo or zero opacity shows the clean photo.
3. **Handle replacement.** The [preview component](../src/components/editor/Preview.tsx) keys the output canvas by image ID, skips superseded animation frames, aborts obsolete work and zeros the target on failure or unmount. Callers should abort a previous render before reusing its target. Native decoding and encoding can finish after cancellation. The engine checks the signal before drawing or returning a result.
4. **Render a final Blob.** `renderExport(file, options, settings)` decodes the original independently and creates a canvas at the full oriented dimensions. It releases the source after drawing and resets the canvas in a `finally` block after encoding. This API has no download or archive side effects.

```ts
const options: RenderOptions = {
  watermark: {
    ...defaultWatermark,
    text: 'Studio',
    position: { u: 0.75, v: 0.25 },
  },
  signal,
}
const preview = await preparePreview(item.file, signal)
try {
  await preview.render(canvas, options)
} finally {
  preview.release()
}
const blob = await renderExport(item.file, options, { format: 'image/png' })
```

PNG and WebP retain source transparency. JPEG composites the source over white before drawing the watermark. JPEG and WebP accept optional quality from 0 to 1. Omit it for the browser default. PNG ignores quality. A missing, empty or mismatched Blob rejects the operation, including a browser falling back to PNG for an unsupported encoder. There is no resolution fallback. Canvas re-encodes pixels and makes no promise of preserving source metadata, color profiles or animation.

### Local export and downloads

1. [ExportControls](../src/components/editor/ExportControls.tsx) probes a blank one-pixel canvas for encoder support. The real encoder checks the Blob size and MIME for every file. Unsupported output fails per file. JPEG and WebP pass the chosen quality as a fraction. PNG omits quality.
2. [ExportDialog](../src/components/editor/ExportDialog.tsx) snapshots files and resolves each watermark by gallery ID. [Output naming](../src/image-processing/output.ts) normalizes Unicode, removes path separators and unsafe characters, protects device names and reserves names case-insensitively before splitting or retrying. Selected items retain gallery order. The browser decides how a download interacts with existing files on disk.
3. [exportBatch](../src/image-processing/exportBatch.ts) awaits one original-resolution render at a time. Logo jobs pass the original File directly into the renderer. No thumbnail, overlay or viewport transform can enter the output. A single job delivers its Blob directly. For multiple jobs, JSZip stores successful images without recompressing them. Report settled file counts and JSZip's own progress separately.
4. [useExportRun](../src/hooks/useExportRun.ts) guards against concurrent runs. Abort signals stop subsequent work. Native decodes, encodes and ZIP generation can finish before control returns. Cancellation suppresses the undelivered group and preserves errors and prior downloads. Archive failure makes undelivered entries retryable. Each group starts a download and keeps one recovery URL until the next run, dialog close or editor unmount. A requested download cannot guarantee an OS save.

ZIP assembly can retain encoded files and the final archive simultaneously. The review suggests smaller groups above 25 files, at 128 MiB of source bytes or at 128 million aggregate pixels. These are heuristics. They do not predict peak memory. A single large original can exceed browser canvas or memory limits. Keep each archive under the classic ZIP entry limit and a conservative 3 GiB encoded payload ceiling. Smaller groups are started separately.

Canvas draws oriented pixels and re-encodes them. FrameStamp does not copy original EXIF, GPS, IPTC or other source metadata. Browser encoders can write their own metadata. ZIP entries expose chosen names and timestamps. This workflow does not guarantee anonymization.

### Local logo lifecycle

- [LogoFields](../src/components/editor/LogoFields.tsx) accepts one local File from its picker or drop area. The editor ignores drops consumed by the logo panel. There is no URL input, fetch or SVG rasterization. `prepareLogo` uses the gallery size, signature and MIME checks before decoding. A replacement becomes active only after its decode and preview copy succeed.
- The session owns the original File, oriented dimensions and a clean canvas capped at 1600 pixels. The dedicated checkerboard preview draws a smaller copy and clears it on replacement or panel unmount. The session releases its cached canvas on replacement, removal or editor unmount. An abort signal prevents late decodes from restoring old logos. Only the fallback decoder needs an object URL, which it revokes after copying or on failure.
- Logo size ranges from 1% to 100% of the shorter oriented photo edge. Divide both logo dimensions by their maximum before fitting. Shared geometry fits the rotated rectangle to the photo and its margins. Transparent padding remains part of the logo rectangle. Canvas multiplies source alpha by the selected opacity during compositing.
- Full-size rendering requires a logo asset in logo mode. It validates and decodes the original File again and closes that decode after drawing. This works even if the cached preview canvas was released. The original photo and logo may both occupy decoded memory during this step.

```ts
const asset = await prepareLogo(logoFile, signal)
try {
  const watermark = { ...defaultLogo, asset, scale: 0.25 }
  return await renderExport(
    item.file,
    { watermark, signal },
    { format: 'image/png' },
  )
} finally {
  asset.release()
}
```

## Editing and delivery

1. **Import.** Accept local files, validate supported types and attempt a decode. Interpret orientation once. Record the oriented dimensions and an independent ID per accepted file. Report failures per item. Use small gallery previews so browsing does not require every full-size image to remain decoded.
2. **Edit.** The active photo and watermark settings determine the preview. Convert keyboard and pointer actions to normalized positions. Keep continuous interaction responsive by coalescing redundant redraws. Ignore and release late results when a selection or settings revision changes.
3. **Preview.** Fit the oriented photo into the available area. Compute a drawing plan from its dimensions and settings. Render the preview at an appropriate display resolution. Wait for the chosen local font or logo to be ready before measuring it.
4. **Export.** Snapshot the intended IDs and settings when the user starts. Decode from each original and reuse the layout rules at full oriented resolution unless the user chose a different size. Encode into a new blob. Refuse an unsupported size or failed encoding with a clear recovery action.
5. **Deliver.** Download an individual copy or package uniquely named results with JSZip for a batch. Start with sequential processing to limit peak decoded memory. Release each working surface promptly. Archive data can still accumulate, so offer smaller batches if packaging exceeds device limits.

Batch cancellation stops new work. Cancel active operations where supported and discard late results otherwise. Keep successful results distinguishable from failed and skipped items. The UI owns progress and retry choices.

## Text layout and fonts

[Text layout](../src/image-processing/textLayout.ts) validates settings and computes the same multiline block for preview and export. A draft accepts up to 1,000 UTF-16 code units, matching the native textarea limit. The engine rejects blank final text. Explicit newlines set the line breaks, with 1.4 em between baselines. Empty rows inside a block keep their space. The textarea may visually wrap while editing. Only Enter adds a rendered line break.

Measure entire lines with Canvas using the selected font, weight, style and native letter spacing. This lets the browser shape joined characters. Each line aligns to the left, center or right of the widest ink bounds, accounting for glyph overhang. The optional contrasting stroke is 0.065 em wide and participates in fitting. The position preset places the complete rotated block.

The controls offer sizes from 1% to 30% of the shorter photo edge, spacing from −5% to 50% of the font size, rotation from −180° to 180° and opacity from 0% to 100%. Extremely long lines can become very small. Split them manually to keep them legible.

Both paths await `document.fonts.load` with the active text before measurement. [Local fonts](ASSETS.md#typefaces) include Inter, Mrs Saint Delafield and the Bengali subset of Noto Sans Bengali. Latin characters can fall back to Inter in the Bengali preset. Generic serif and monospace families depend on the device. Browsers can synthesize italic or approximate weights for faces that lack them. Other scripts and emoji depend on installed glyphs and browser shaping. The spacing control is disabled without native Canvas letter spacing. Never simulate tracking by splitting joined characters.

## Watermark geometry

[Geometry](../src/image-processing/geometry.ts) operates on oriented source dimensions. The renderer measures the text block at a fixed 256 px reference size, then divides the measured bounds by 256. This gives the same proportions for both targets. The default is white Inter at 80% opacity with a soft shadow. Use a local font family name, six-digit hex color and clockwise rotation in degrees.

The desired font size is `fontSize × min(width, height)`. For example, 0.05 gives 100 px on either a 3000 × 2000 or 2000 × 3000 photo. For ink dimensions `w` and `h`, the rotated width is `|cos θ| w + |sin θ| h` and the rotated height is `|sin θ| w + |cos θ| h`. Fit these bounds before clamping the center. A uniform margin reserves 0–20% of the shorter edge on each side with a 3% default. The optional shadow falls outside the ink bounds.

The shared drawing path scales the source coordinate system to the target canvas, translates to the center, rotates and scales the text around its measured ink center. Shadow distances use backing pixels. Fractional preview dimensions are rounded at allocation. Anti-aliasing, compression and JPEG's opaque background can affect individual pixels.

Use the center of the watermark as its anchor. Store `u` and `v` in the closed interval `[0, 1]` relative to the oriented photograph. The top left is `(0, 0)` and the bottom right is `(1, 1)`. Browser margins, letterboxing, future frames and control overlays are outside this coordinate space.

For a pointer and a displayed photo rectangle measured in the same CSS pixel space, compute the desired center after accounting for the pointer's offset from the center at drag start.

```text
u = (centerX - photoLeft) / displayedPhotoWidth
v = (centerY - photoTop) / displayedPhotoHeight
outputCenterX = u * outputPhotoWidth
outputCenterY = v * outputPhotoHeight
```

Skip geometry on zero-sized surfaces. Use the actual image rectangle inside the preview, even when the canvas backing store has more pixels than its CSS size. Use a consistent relative size for the mark, preserve a logo's aspect ratio and measure text with the same font in both paths.

For rotated width `w`, margin `m` and photo width `W`, clamp `u` to `[a, 1 - a]` where `a = (w / 2 + m) / W`. Apply the same rule vertically. Each preset chooses the lower limit, midpoint or upper limit independently per axis. Explicit overflow allows a manual center anywhere in the unit square. The canvas crops anything beyond the edge. Recompute bounds for each photo.

**Worked example.** A 600 by 400 preview with its photo origin at (50, 20) and a mark centered at (500, 120) yields (0.75, 0.25). On a 6000 by 4000 export the center is (4500, 1000). A narrower viewport changes only the preview calculation.

[PreviewViewport](../src/components/editor/PreviewViewport.tsx) fits the oriented image inside a measured viewport, applies zoom and bounds pan. The frame contains the preview canvas and a separate [selection overlay](../src/components/editor/WatermarkSelection.tsx) built from the same measured ink and rotation. Guides, focus rings and handles live in the DOM.

[Interaction geometry](../src/image-processing/interaction.ts) converts captured pointer deltas through the displayed frame into original image pixels. Each axis snaps within six CSS pixels of center. Keyboard nudges bypass snapping. Resizing projects motion onto the rotated corner diagonal, preserving proportions and the opposite corner until constrained. Rotation uses the change in pointer angle around the starting center. These edits update the same settings consumed by preview and full-resolution drawing.

## Resource lifetime and privacy

| Resource                        | Owner and release point                                                                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Original file                   | The session keeps a read-only reference until removal or reset. An active job releases its reference when done. Never write back.                                         |
| Thumbnail, logo or download URL | The creator calls `URL.revokeObjectURL` when the last consumer is finished. Avoid revoking during image loading or before a download has begun.                           |
| Decoded bitmap                  | Its decoding job or preview owner calls `close()` when the last draw completes, including stale or failed work.                                                           |
| Canvas                          | Reuse the active preview surface. On disposal, clear backing storage by resetting dimensions and dropping references. Release temporary export surfaces in cleanup paths. |
| Local analysis and masks        | V3 jobs discard temporary data when replaced, cancelled or finished. Never transmit inputs or derived data.                                                               |

Make cleanup safe to repeat. Use effect cleanup for UI-owned resources and `finally` for job-owned resources. Account for replacement, removal, errors, cancellation and unmount. Keep filenames, metadata and image content out of logs, telemetry, remote URLs and error reports.

## Evolution and verification

Vitest runs pure geometry, validation and state integration tests in Node. Playwright covers browser APIs, input, accessibility interactions and actual downloads. Separate [production checks](../tests/release.production.ts) exercise the static build and monitor network activity after editor load. CI runs all three suites without deploying.

The [download hook](../src/hooks/useExportRun.ts) owns one Blob URL at a time. If initiating a download throws, it revokes the URL immediately and reports the group as failed. Otherwise the summary retains a manual link until the next run or unmount, because browsers can suppress automatic downloads without throwing.

Use standard browser APIs first. Check actual decoding, encoding and canvas behavior on target browsers. Prefer a clear local error or a supported local fallback when a capability is missing. Measure long tasks and peak memory on representative devices before introducing workers, offscreen rendering or parallel jobs.

V2 can extend the drawing plan with output dimensions and a frame while keeping the photograph's coordinate space separate. V3 can suggest settings or supply a mask through the same pipeline. Keep manual rendering available independently of local analysis.

See [test cases](../tests/README.md) and [release criteria](PRODUCT_REQUIREMENTS.md). Update this document when ownership, coordinate conventions, dependencies or privacy decisions change.
