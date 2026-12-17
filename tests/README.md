# Testing FrameStamp

Run `npm test` from the project root to run Vitest followed by Playwright. Install dependencies with `npm ci`. Each test runner discovers a distinct file pattern.

- `npm run test:unit` uses Node and Vitest for `*.test.ts`. It includes [file validation](validation.test.ts), [gallery and history integration](gallery.test.ts) and [output naming, quality and grouping](output.test.ts).
- `npm run test:e2e` uses Playwright for `*.spec.ts`. It starts a separate Vite server on 127.0.0.1 port 5174 with an isolated optimizer cache. Two workers limit concurrent canvas memory. Use `npm run test:e2e -- --workers=1` on constrained machines.
- Run `npm run build` then `npm run test:production` for `*.production.ts`. Playwright serves the existing `dist/` at 127.0.0.1 port 4174. The [release scenario](release.production.ts) checks direct routes, reloading, mixed imports, the input bytes, keyboard placement, PNG pixels, ZIP integrity and network activity at 375 and 1440 pixels. Keep both test ports free.

[Landing tests](landing.spec.ts) cover the sample toggle and image selection, local network boundary, theme persistence between routes, editor status, section focus, FAQ keyboard controls and mobile navigation with reduced motion.

[Editor tests](editor.spec.ts) cover the empty workspace, disabled controls, watermark tabs, grid setting, tablet layout and phone sheets. Replace the corresponding disabled-state expectations with behavior tests as each action becomes available.

[Gallery tests](gallery.spec.ts) generate synthetic files and check validation, mixed drops, the picker, duplicate names, orientation, original bytes, thumbnail dimensions, selection, removal and layout changes. They monitor HTTP requests, count object URLs in the fallback decoder path and delay a native decode to verify cancellation and bitmap cleanup.

[Geometry tests](geometry.test.ts) run pure calculations in Vitest. [Rendering tests](render.spec.ts) import the renderer through Vite in Chrome. They compare normalized bounds from pixel data after a redraw, verify alpha and output formats, and exercise cancellation and encoder errors. Run `npm run test:unit -- tests/geometry.test.ts` and `npm run test:e2e -- tests/render.spec.ts`.

Production tests run on Chromium, Firefox and WebKit. The development suite uses a Chromium browser only. Run `npx playwright install chromium firefox webkit`. The Chromium project defaults to installed Google Chrome. To use Playwright’s bundled Chromium as CI does, set `PLAYWRIGHT_CHANNEL=chromium` in your shell before testing. For PowerShell, use `$env:PLAYWRIGHT_CHANNEL = 'chromium'`.

[Design system tests](design-system.spec.ts) cover dark defaults, saved and blocked preferences, keyboard controls, dialog focus return, validation, disabled controls and a narrow touch layout. They exercise the showcase without importing user files. When the showcase is removed, move these tests to a dedicated test fixture or equivalent production workflows.

[Text layout tests](text-layout.test.ts) check input ranges, baseline spacing, ink alignment, outlined bounds and rotation. [Watermark tests](watermark.spec.ts) exercise the controls, blank and zero-opacity previews, reset, redraw counts, mixed Bangla and Latin PNG output, long lines and phone sheets. Use `npm run test:unit -- tests/text-layout.test.ts` and `npm run test:e2e -- tests/watermark.spec.ts`.

[Logo tests](logo.spec.ts) use synthetic raster files to verify transparent compositing, portrait, landscape and square proportions, rotation, switching, replacement and removal. They also check rejected SVG and damaged files, late decodes, canvas and URL cleanup, mobile sheets and full-size PNG generation after releasing the cached logo. Run with `npm run test:e2e -- tests/logo.spec.ts`.

[Positioning tests](positioning.test.ts) cover presets, normalized placement, rotation, offsets, bounds, history and overrides. [Gesture tests](gestures.spec.ts) exercise pointer capture, emulated touch, keyboard movement, pan, zoom, cancellation, photo scope and logo undo.

[Export tests](export.spec.ts) check progress, cancellation, failure isolation, retries and URL cleanup. They reopen browser downloads and inspect ZIP entries, original dimensions, per-photo watermark pixels and alpha. Run with `npm run test:e2e -- tests/gestures.spec.ts tests/export.spec.ts`. To isolate a production engine after a build, use `npm run test:production -- --project=firefox`.

## Manual workflow checks

[Refinement tests](refinement.spec.ts) compare preview pixels and a downloaded PNG, exercise zoomed presets and keyboard focus, dismiss nested confirmation dialogs and check reduced motion and overflow at 375, 768, 1024 and 1440 pixels.

| Area                 | Test case                                                                        | Expected result                                                                                           |
| -------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Geometry             | Place the center at (500, 120) on a 600 by 400 photo offset by (50, 20)          | Normalized center is (0.75, 0.25). A 6000 by 4000 export centers the mark at (4500, 1000).                |
| Bounds               | Try each corner, an oversized logo and a zero-width surface                      | The fitted mark stays in bounds. Invalid surfaces defer drawing without invalid coordinates.              |
| Import and selection | Mix two identically named files, a rotated image and damaged data                | Valid files remain distinct. Orientation is applied once. The damaged item receives an error.             |
| Async cleanup        | Change selection mid-decode, replace a logo and unmount the editor               | Stale work cannot overwrite the latest preview. Unused URLs, bitmaps and canvases are released.           |
| Export               | Compare the preview with a reopened copy and the source bytes before and after   | Placement agrees within final pixel rounding. Source bytes and default oriented dimensions are unchanged. |
| Batch failure        | Simulate encoding failure for one item and cancel remaining work                 | No new jobs start after cancellation. The summary separates completed, failed and skipped items.          |
| Privacy              | Monitor browser requests while importing, editing and exporting synthetic images | No image data, filenames, metadata or derived content leave the device.                                   |
| Accessibility        | Use keyboard alone, then a narrow touch layout                                   | Controls remain labeled and reachable. Placement works without dragging. Status changes are announced.    |

Use deterministic unit tests for geometry and state transitions. Use a real browser for canvas encoding, interaction and network checks. Create subdirectories only as tests accumulate. The Node TypeScript project includes `tests/**/*.ts` and both test runner configurations.

Generate small synthetic images and metadata for tests. Keep personal photographs, private client data and sensitive EXIF out of version control. Record manual checks separately from automated results in [progress](../docs/PROGRESS.md).
