# FrameStamp progress

## 2026-12-17 — Step 13 · V1.0 release candidate

- Prepared `1.0.0-rc.1` locally. See the [readiness report](RELEASE_READINESS.md) for results, corrected failures, bundle sizes and outstanding checks. Added [contribution guidance](../CONTRIBUTING.md), screenshots, release documentation, a favicon, metadata, MIT licensing for original code and generated license notices. The [CI workflow](../.github/workflows/ci.yml) checks pull requests and pushes. [Deployment instructions](DEPLOYMENT.md) cover Vercel SPA routing and hosted verification.
- Separated Vitest from Playwright. A dedicated Vite test server uses its own cache and port. Fixed the failed-download URL lifetime and verified a successful retry. The existing gallery reducer now uses an explicit type-import extension for Node tests.
- Clean lockfile install, dependency audit, ESLint, strict TypeScript, Prettier and Vite build passed. All 18 Vitest and 53 development browser tests passed. Repeated the development checks with installed Chrome. Six production scenarios passed across Chromium, Firefox and WebKit at 375 and 1440 pixels. PNG pixels, input bytes and ZIP entries matched expectations. No HTTP(S) requests or WebSockets were observed during the tested local editing and download workflow.
- To reproduce, follow [testing guidance](../tests/README.md), run `npm test`, `npm run build` and `npm run test:production`. Check a mixed import, both watermark modes, per-image overrides and downloaded copies in the production preview.
- Pending release checks include hosted CI and routing, physical devices, assistive technology and stress testing under memory pressure. The working tree has no commits or configured remote. No commit, tag, push, deployment or public release was made.

## 2026-12-17 — Step 12 complete

- Refined Home, navigation, About, gallery, editor and export review. About explains file handling, metadata and session lifetime. Raised field border contrast, enlarged touch controls and improved error messages. Fixed a clipped default filename suffix, ambiguous cancellation labels and offscreen positioning at high zoom.
- **Before** displays the cached original. **After** restores the edit. Comparison keeps pan, zoom, history and export settings intact. Editing restores After. Fit resets zoom and pan. New presets bring the mark back into view. The rotation handle switches sides near an edge. The rotation slider remains available when neither side fits.
- Tab to the placement grid and use arrows, Home or End. Keyboard nudges announce original coordinates. Escape closes only the top dialog. Confirm gallery removals, clearing and leaving via the editor Home link with a loaded photo or logo. Browser Back and reload can still clear the session.
- A stale empty gallery module on the development server was refreshed before verification. Formatting, lint, strict TypeScript, all 69 Playwright tests including [five new regressions](../tests/refinement.spec.ts) and the production build passed. Production Chrome checks at 320, 375, 736, 768, 832, 1024, 1056 and 1440 pixels in both themes found no horizontal overflow in the tested regions, page errors or HTTP requests after editor load. Reopened three-image ZIPs with CRC checks at 375 and 1440 pixels and verified 1500 × 1000 output dimensions. Physical devices, screen readers, Safari and Firefox remain unverified.
- Run `npm run dev`, open `/editor`, import photos, compare at high zoom, move between presets and press Fit. Cancel Clear with Escape. Export while viewing Before and verify the copy includes the watermark. No commit, push or deployment was made.

## 2026-12-17 — Step 11 complete

- The V1 editor exports the active photo, checked items or the whole gallery. [Export review](../src/components/editor/ExportDialog.tsx) snapshots each photo's effective settings. Users can change the common name and default `_framestamp` suffix, choose smaller groups and review metadata behavior. JPEG and WebP use the chosen quality. PNG is lossless. Original oriented dimensions are preserved.
- The [sequential queue](../src/image-processing/exportBatch.ts) renders original files one at a time. Multiple outputs use JSZip. Progress reports real file results and archive work. The summary includes per-file errors, retry and a download recovery link. Cancellation discards the current undelivered group. See [ownership and memory considerations](ARCHITECTURE.md#local-export-and-downloads). Native operations may finish before cancellation takes effect.
- Canvas re-encodes pixels without copying source metadata. A synthetic EXIF orientation segment was absent from the downloaded Chrome JPEG, which retained the correct oriented dimensions. Encoders may add metadata. Filenames, visible content and ZIP timestamps may reveal information.
- Ran Prettier, ESLint, strict TypeScript, all 64 Playwright tests and Vite production build successfully. The first full run caught a changed font-size keyboard increment. Restoring the original half-point percentage step fixed the mixed Bangla and Latin pixel comparison. [Export tests](../tests/export.spec.ts) reopen actual images and ZIP entries, check names, original logo and text placement, output formats, failures, retry, cancellation, URL cleanup and split downloads.
- Checked the production editor in Chrome at 11 widths from 320 to 1440 pixels in both themes. Verified downloaded ZIP entries and dimensions at 320 and 1440 pixels. No horizontal overflow, page errors or HTTP requests appeared after editor load during this workflow. Physical devices, screen readers, Firefox, Safari and stress tests at device memory limits remain unverified.
- Run `npm run dev`, visit `/editor`, import two photos sharing a filename and set an override. Compare a single download to the preview, then unzip a batch and check both copies. Try smaller groups and cancellation. No release, commit, push or deployment was made. Await the next requested milestone.

## 2026-12-16 — Step 10 complete

- Added direct manipulation for text and logo watermarks, proportional corner resizing, clockwise rotation, nine presets, center snapping, edge margins, optional overflow, zoom and pan. [Geometry](ARCHITECTURE.md#watermark-geometry) uses oriented image coordinates. The DOM selection and guides never enter the output canvas.
- [Session history](../src/state/watermarks.ts) keeps up to 50 edits, grouping pointer drags and slider gestures. **This photo only** forks the shared draft. **Apply to all** replaces all exceptions with the current draft. History stores logo File references and releases obsolete preview surfaces.
- Twelve [geometry and state](../tests/positioning.test.ts) and [gesture](../tests/gestures.spec.ts) checks passed, including pointer capture, emulated touch, keyboard nudges, pan, zoom, cancellation, scope and undo. The subsequent full suite covers both milestones.
- Drag the selection, press Escape during movement or tab to the mark and nudge with arrows. Shift moves ten original pixels. Hold Alt to bypass center snapping. Use the placement controls when handles are hard to reach at a given zoom.

## 2026-12-16 — Step 9 complete

- [Logo controls](../src/components/editor/LogoFields.tsx) accept a local PNG, JPEG or WebP up to 50 MiB by picker or drop onto the logo area. A checkerboard shows transparency. Replace and remove are available. Failed replacements leave the previous logo active. SVG and remote URLs are unsupported.
- Text and logo settings are separate branches of a typed union. Switching modes, closing mobile sheets and resizing retain both drafts. Logo size defaults to 25% of the shorter photo edge, opacity to 80%, and placement to bottom right. Reset keeps the logo file. The position grid, rotation, opacity, fit and rendering path are shared with text.
- [Logo lifecycle](ARCHITECTURE.md#local-logo-lifecycle) covers ownership, cancellation, preview disposal and full-resolution rendering. The preview cache is limited to 1600 pixels on the longest edge. Final Blob generation reopens the original logo. Simultaneously decoded full-size photos and logos can exceed browser memory even within the file limits.
- Prettier, ESLint, strict TypeScript, all 44 tests and the production build passed. Five [logo tests](../tests/logo.spec.ts) verify transparent compositing, rotation, opacity, wide, tall and square assets, mode and layout changes, SVG and corrupt file rejection, URL and bitmap cleanup, cancellation, and full-resolution generation after releasing the preview.
- Checked production Chrome in both themes at 11 widths from 320 to 1440 pixels. No horizontal overflow, page errors or HTTP requests were observed during the tested logo workflow after editor load. Visually checked desktop and phone previews. Physical devices, Safari, Firefox and screen readers remain unverified.
- Run `npm run dev`, import photos at `/editor`, choose **Logo**, add a transparent PNG and adjust the controls. Switch to **Text** and back, try a damaged replacement, then remove the logo. Free positioning and downloads remain pending. Await the next requested milestone.

## 2026-12-16 — Step 8 complete

- Connected the Text panel to the live preview through a session-scoped [watermark context](../src/hooks/useWatermark.ts). Multiline text, font family, weight, style, relative size, color, letter spacing, line alignment, rotation, opacity, shadow, outline, nine placement presets and reset are available. All photos share the settings. The phone sheet leaves the active photo visible above the controls.
- [Text layout](../src/image-processing/textLayout.ts) measures whole shaped lines with a fixed 1.4 em baseline interval. Preview and full-size Blob generation use the same measured bounds, stroke, rotation and proportional fit. The active preview keeps a clean reduced canvas until replacement or unmount. Editing schedules a frame and cancels stale draws. A blank draft shows the original, while final rendering rejects empty text.
- Added a local Noto Sans Bengali variable font and its license. See [asset credits](ASSETS.md#typefaces) and [font limitations](ARCHITECTURE.md#text-layout-and-fonts). Generic families, missing glyphs and synthesized font styles can differ across devices. Browsers without native Canvas tracking disable letter spacing. Very long lines can shrink significantly.
- Prettier, ESLint, TypeScript, all 39 tests and the Vite production build passed. New [unit tests](../tests/text-layout.test.ts) and [editor tests](../tests/watermark.spec.ts) verify settings, alignment, long rotated text, zero opacity, reset, source reuse and Bangla/Latin rendering against an independently encoded PNG. An early test counted only opaque stroke pixels. The final check includes antialiased outline coverage.
- Production Chrome checks covered both themes at 11 viewport widths from 320 to 1440 pixels. No page errors or horizontal overflow were observed. After editor load only local font requests were observed. Physical devices, screen readers, Safari and Firefox remain unverified.
- Run `npm run dev`, open `/editor`, import several photos, enter Bangla and English on separate lines and change weight, color, alignment and placement. Try zero opacity, reset and the phone sheet. Logo watermarking, free positioning and downloads remain pending. Await the next requested step.

## 2026-12-16 — Step 7 complete

- The active preview shows a white FrameStamp mark in Inter at 80% opacity, sized to 5% of the shorter oriented edge with a 3% bottom-right margin. The disabled text controls reflect these defaults. No interactive customization, logo rendering, downloads or ZIP workflow was added.
- [Rendering](../src/image-processing/render.ts) uses the gallery decoder and [shared geometry](../src/image-processing/geometry.ts) for a reduced preview (1600 px maximum edge) and full-resolution Blob generation. PNG and WebP retain transparency. JPEG composites over white. Unsupported encoder fallback and empty output fail explicitly. See the [pipeline and API](ARCHITECTURE.md#text-rendering-pipeline).
- Formatting, lint, strict TypeScript, all 32 tests and production build passed. Added five [geometry tests](../tests/geometry.test.ts) and five [browser rendering tests](../tests/render.spec.ts). The EXIF fixture now verifies reopened output dimensions too. The first six-worker run exhausted Chrome resources. Playwright now defaults to two workers. Updated the FAQ test to match the revised sample description.
- Production Chrome checks across 11 widths from 320 to 1440 CSS pixels in both themes found no horizontal overflow, page errors or HTTP requests during import, preview, keyboard selection, panel changes and clearing after editor load. Reviewed the default watermark on desktop and phone layouts.
- To verify, run `npm run dev`, open `/editor`, import portrait, square, transparent and landscape files and switch thumbnails rapidly. Check that each preview shows one mark, the original dimensions stay visible and the source file is unchanged. Run `npm run test:e2e -- tests/render.spec.ts` to exercise the Blob API.
- Full-size decoding and output still depend on browser memory and canvas limits. Font fallback, rasterization and encoder availability can vary. Firefox, Safari, physical devices and screen readers remain unverified. Await the next requested milestone.

## 2026-12-16 — Step 6 complete

- The editor now supports local multi-file picking and drag and drop for JPEG, PNG and WebP. Each file must be nonempty, at most 50 MiB, match a supported signature and decode successfully. Per-file errors leave other imports usable. Users can cancel queued work.
- [useImageGallery](../src/hooks/useImageGallery.ts) runs a single import queue above the responsive panels. The [reducer](../src/state/gallery.ts) separates active preview from checkbox selection and uses session IDs for duplicate names. Only the active preview displays an original. Row thumbnails are at most 160 pixels on the longest side. Leaving the editor clears the in-memory gallery.
- Prettier, ESLint, strict TypeScript, all 22 Playwright tests and the production build passed. Seven [gallery tests](../tests/gallery.spec.ts) cover validation, picker and drop behavior, duplicate names, EXIF orientation, original bytes, selection, removal, cancellation, URL and bitmap cleanup, network activity and phone layout changes.
- A separate production Chrome check used three bundled images at 11 viewport widths from 320 to 1440 CSS pixels in both themes. No horizontal overflow, page errors or HTTP requests were observed during import, preview, resizing, theme changes or clearing after editor load.
- Run `npm run dev` and open `/editor`. Try duplicate names, mixed formats and a damaged file. Preview with Enter, toggle checkboxes, remove individual or selected photos, then clear. Verify the gallery survives resizing and clears on navigation.
- Large pixel dimensions can exceed browser memory even within the byte limit. Pending native decodes may finish after cancellation, but their results are discarded. Firefox, Safari, physical devices and screen readers remain unverified. Watermarking, history, zoom and export remain disabled. Await the next requested milestone.

## 2026-12-16 — Step 5 complete

- Replaced the editor concept page with a standalone, lazy-loaded [workspace](../src/pages/Editor.tsx). Desktop has three columns, tablet has collapsible sidebars and mobile reuses the panels in modal bottom sheets. The landing page retains its static illustration.
- Home navigation, theme switching, the session-only background grid preference, Text and Logo tabs, sidebar toggles and sheet controls work. Image handling, history, zoom, watermark settings and export remain disabled. The gallery has no thumbnails or selection. Dimensions and format are unknown until import exists.
- Prettier, ESLint, TypeScript, all 15 Playwright tests (including five [editor tests](../tests/editor.spec.ts)) and the production build passed. Production Chrome checks covered both themes at 16 viewport widths from 320 to 1920 CSS pixels. No horizontal overflow, external requests or page errors were observed. Home did not request the editor bundle before navigation.
- Run `npm run dev` and open `/editor`. Try the grid toggle in settings, keyboard navigation between tabs, both tablet sidebars and all three mobile sheets. Physical devices, screen readers, Firefox and Safari remain unverified.
- Await the next requested milestone. V1 import and image processing have not started.

## 2026-12-16 — Step 4 complete

- Home now includes a sample watermark comparison, labeled workspace illustration, planned features and workflow, privacy details and a native FAQ. The samples are bundled locally. See [asset credits](ASSETS.md) for sources and license notices.
- React Router serves `/`, `/editor`, `/about` and a fallback page. The development showcase moved to `/design-system`. Start Editing opens a preview only. No import, processing or export functionality has been implemented.
- The shared header includes navigation and the persisted theme toggle. The footer credits Suvra Chandra Das. No verified public repository was supplied. GitHub stays unlinked until the [optional configuration](../README.md#optional-github-link) is set.
- Formatting, lint, strict TypeScript, all ten Playwright tests and the production build passed. A separate production check verified direct navigation, absence of the development showcase, the GitHub placeholder, local asset requests, touch menu and FAQ interactions, and no horizontal overflow in either theme at eight widths from 320 to 1440 CSS pixels.
- Manually inspect `/` with `npm run dev`, switch sample images and watermark visibility, then follow the calls to action. Check the production version with `npm run preview`. Physical devices, assistive technology, Safari and Firefox remain unverified. Static hosts will need an SPA fallback.
- Await the next development instruction. V1 image import remains planned.

## 2026-12-16 — Step 3 complete

- Added the [design system](DESIGN_SYSTEM.md), semantic Tailwind tokens, persistent dark and light themes, typed React controls, native dialog, Radix menu and tooltip, and Lucide icons. Only the theme preference is stored.
- Run `npm run dev` to inspect the temporary component library. The production app retains the FrameStamp heading and theme picker. No landing page, editor, image processing or V1 workflow was added.
- Added Playwright and [six browser tests](../tests/design-system.spec.ts). Chrome passed the theme, blocked storage, keyboard, focus, error, reset and phone-width checks. A local production preview confirmed the saved theme and absence of showcase markup and strings in the JavaScript bundle.
- Prettier, ESLint, strict TypeScript, all six Playwright tests and the production build passed. Additional temporary Chrome checks confirmed a 2px keyboard focus outline, no spinner animation with reduced motion and no horizontal page overflow at 320, 375, 390, 768, 1024 and 1440 CSS pixels in both themes.
- Visually reviewed dark desktop and light mobile layouts. The primary button's white text measured 5.86 to 1 in dark mode and 6.62 to 1 in light mode. Screen reader, Firefox, Safari and physical touch device testing remain open.
- Check [the roadmap](ROADMAP.md) for planned work. Await the next requested milestone. When removing the showcase, preserve interaction coverage with an equivalent fixture or app flow.

## 2026-12-16 — Step 2 complete

The repository now documents the product and planned frontend architecture. The running app is still the Step 1 placeholder. No release has shipped.

- Start with [AGENTS.md](../AGENTS.md) and the [README](../README.md). See [requirements](PRODUCT_REQUIREMENTS.md), [architecture](ARCHITECTURE.md), [roadmap](ROADMAP.md) and [changelog](CHANGELOG.md) for product and implementation context.
- Empty source directories reserve space for components, pages, hooks, state, image processing and shared types. Remove each `.gitkeep` when real files arrive. [Testing guidance](../tests/README.md) records planned checks.
- Future work should keep processing independent of React, place watermark centers in normalized photo coordinates and render exports from the original file. No state library, processing code, dependencies or test framework were added.
- The first planned V1 milestone is local multi-image import. Supported file formats and test tooling are still open. Wait for the developer's next instruction before implementing it.

### Step 2 verification

- Prettier, ESLint, TypeScript and the production build passed. A temporary Node check resolved 45 local links across eight Markdown files, including three heading anchors, and verified the six empty source directories.
- SHA-256 comparisons confirmed that the 11 existing application, package and tooling files checked were unchanged. Tailwind picked up unused utility names from the documentation. The production stylesheet grew from 5.43 kB to 5.50 kB without changing the placeholder's classes.
- No permanent test command exists yet. No browser interaction tests were run for this documentation step.
- For a manual check, follow the README links, review the release scopes and run `npm run dev`. The page should still show only the centered FrameStamp heading.

## 2026-12-16 — Step 1 complete

The development environment is initialized. The only screen is a centered FrameStamp heading. There are no photo inputs, processing features, backend services, or authentication. Future photo processing must stay in the browser.

### Setup and decisions

- Created a Vite React TypeScript project with npm and initialized local Git on `main`. No remote was configured.
- Used Node.js 22.23.4, npm 10.8.3, and Git 2.45.2 for setup. React Router requires Node.js 22.22.0 or newer.
- Enabled strict TypeScript for both the browser app and Vite config. TypeScript 6.0 satisfies the installed `typescript-eslint` peer range. Recheck compatibility before upgrading to TypeScript 7.
- Replaced the template's Oxlint setup with ESLint and React rules. Prettier handles formatting separately.
- Integrated Tailwind CSS via `@tailwindcss/vite`. Lucide React, React Router, and JSZip are installed for future steps and unused by the placeholder. Canvas is a browser API.
- See [the README](../README.md) for setup and scripts. The lockfile records the installed versions.

### Verification

- ESLint, TypeScript checking, and the production build passed.
- Two temporary Node smoke tests passed. They checked the rendered main heading and confirmed that the preview server returned HTML, JavaScript, and compiled Tailwind styles.
- No permanent test suite or browser UI tests were added for this placeholder.
- For a manual check, run `npm run dev` and open the printed URL. Expect one centered FrameStamp heading on a dark background.
