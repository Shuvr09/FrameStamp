# FrameStamp roadmap

The roadmap sets the delivery order. Work starts on a milestone when requested. The [product requirements](PRODUCT_REQUIREMENTS.md) define acceptance criteria, and [progress](PROGRESS.md) records verified work. No release dates are scheduled.

## Foundation

- [x] Initialize React, TypeScript, Vite, Tailwind CSS, linting, formatting and local Git.
- [x] Document product scope, development rules, architecture and tests. Create source directory boundaries.
- [x] Build the shared design system, theme preference, development showcase and initial browser tests.
- [x] Add the public landing page, sample watermark comparison, responsive navigation, footer and Home, Editor and About routes.
- [x] Establish the responsive editor workspace and disabled control placeholders at `/editor`.

## V1 — Local watermarking

Deliver one complete workflow before expanding the available export options.

- [x] **1. Local import.** Accept multiple JPEG, PNG and WebP files, validate each decode and surface per-file errors. Test validation and cancellation.
- [x] **2. Gallery.** Display thumbnails, select and remove photos, and verify cleanup and empty states. Test duplicate names and mixed orientations.
- [x] **3a. Text rendering engine.** Share geometry between a reduced canvas preview and full-size Blob generation. Verify placement, rotation, alpha and format handling. Show a sample mark on the active photo.
- [x] **3b. Text controls.** Customize multiline text, typography, spacing, color, opacity, rotation, effects and preset alignment. Verify Bangla rendering, preview reuse and reset.
- [x] **4. Interactive positioning.** Support pointer, touch and keyboard placement, resizing, rotation, margins, snapping, zoom, pan, history and photo-specific overrides.
- [x] **5. Logo preview.** Support local logos, transparency, proportional sizing and replacement. Verify switching, original-asset rendering and cleanup.
- [x] **6. Individual export.** Connect output and download controls to the renderer. Document metadata behavior and compare the downloaded copy with the preview.
- [x] **7. Batch export.** Define how settings apply across the selection. Add collision-safe filenames, archive download, progress, cancellation and per-item failures.

### V1 release checks

- [x] Verify the [acceptance scenario](PRODUCT_REQUIREMENTS.md#v1--watermark-and-export) on desktop and emulated phone layouts, including original bytes, dimensions, downloads and request monitoring.
- [x] Add Vitest, browser regressions, CI checks, production verification, licensing and [deployment instructions](DEPLOYMENT.md).
- [ ] Run the hosted workflow and verify routing, assets and privacy on an authorized preview. Record browser and device coverage in the [readiness report](RELEASE_READINESS.md).
- [ ] Obtain release approval, finalize the version and dated changelog, then publish the approved build.

## V2 — Brand and delivery tools

- [ ] **1. Brand presets.** Define explicit local storage, apply and delete behavior, including logo handling.
- [ ] **2. Metadata privacy controls.** Verify which fields are retained or removed using synthetic metadata fixtures.
- [ ] **3. EXIF photography frames.** Render selected fields, handle missing values and preview frame dimensions.
- [ ] **4. Compression and resizing.** Add explicit quality and dimension controls while retaining original-size defaults.
- [ ] **5. Social media export profiles.** Build on resizing with named target sizes and a visible fit or crop preview.
- [ ] **6. Large-batch optimization.** Measure baseline memory and responsiveness, address observed bottlenecks and compare results on the same workloads.

**Release check.** Reopen exported files to verify dimensions and metadata choices. Check preset deletion, frame content, batch cancellation and V1 regressions.

## V3 — On-device assistance

- [ ] **1. Intelligent watermark positioning.** Evaluate local placement suggestions against varied backgrounds. Retain manual control.
- [ ] **2. Adaptive watermark appearance.** Preview changes in contrast and readability with an explicit override.
- [ ] **3. Face-aware placement.** Evaluate face avoidance without identification or retention.
- [ ] **4. Subject segmentation.** Produce inspectable temporary masks on supported devices. Provide a manual fallback.
- [ ] **5. Behind-subject watermarking.** Share mask composition between preview and export. Verify edge quality and foreground fallback.

**Release check.** Test with assistance unavailable, disabled and cancelled. Verify that manual export still works, that masks are released and that no image data leaves the device.

## Every milestone

Run linting, type checking, formatting checks, applicable tests and a production build. Record results and gaps in [progress](PROGRESS.md). Update the [changelog](CHANGELOG.md) and any affected decisions. Mark work complete only after verification.
