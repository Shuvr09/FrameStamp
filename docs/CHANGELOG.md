# FrameStamp changelog

Record changes under Unreleased as work lands. When a version ships, move its entries into a dated version section with the newest release first. Keep future features in the [roadmap](ROADMAP.md).

## Unreleased

### Added

- Prepared V1.0 release candidate 1. Added Vitest, Playwright production checks, GitHub Actions CI, Vercel route fallback, local favicon, page metadata and generated dependency notices.
- Added contribution and deployment instructions, the MIT license for original code, screenshots and a [release-readiness report](RELEASE_READINESS.md).

- Added Before and After views, keyboard navigation for placement presets, focus handling between export steps and confirmation before removing photos, clearing the gallery or leaving a populated editor via Home.
- Refined the landing page, About and privacy guidance, editor touch targets, zoom and fit behavior, contrast, reduced motion and feedback for imports and exports.

- Added full-resolution JPEG, PNG and WebP downloads where supported. Export the active photo, checked photos or all photos with custom names, quality controls, ZIP groups, progress, cancellation, per-file retries and a summary. Added tests that reopen downloaded files.
- Added direct text and logo positioning, proportional resizing, rotation, center guides, keyboard nudging, edge margins, optional overflow, zoom and pan. Added session undo and redo, photo-specific settings and reversible **Apply to all** with geometry and gesture tests.

- Added local PNG, JPEG and WebP logo watermarking, a checkerboard preview, replacement and removal, proportional sizing and shared placement controls. Text and logo settings survive mode changes.
- Added tests for logo alpha, aspect ratios, rotation, invalid replacements, cancellation, cleanup and rendering from the original logo.
- Added live multiline watermark editing, font weight and style, text and block alignment, color, proportional sizing, letter spacing, opacity, rotation, shadow, outline and reset. Phones keep the preview visible above the editing sheet.
- Bundled Noto Sans Bengali for local Bangla rendering. Added settings, multiline layout, redraw, reset and preview-to-PNG tests.
- Added a local text watermark renderer and a default FrameStamp preview. The engine shares placement and rotation calculations between a reduced preview and full-size JPEG, PNG or WebP Blob generation.
- Added geometry and browser rendering tests for proportional sizing, bounds, orientation, opacity, alpha, format rejection and cleanup.
- Added browser-only JPEG, PNG and WebP import with file picking, drag and drop, per-file errors, progress and cancellation.
- Added thumbnails, original photo previews, image details, independent multi-selection and gallery removal controls. Added tests for duplicate filenames, orientation, privacy and resource cleanup.
- Added a standalone editor workspace with gallery, image preview, watermark controls, export toolbar, tablet sidebar toggles and mobile sheets. Download controls remain disabled.
- Added keyboard and touch tests for the workspace, including preview settings and focus restoration.
- Added the public landing page with a sample watermark comparison, illustrated workspace, planned features, workflow, privacy and FAQ sections.
- Added shared responsive navigation, theme toggle, developer credit, optional verified GitHub link and Home, Editor and About routes.
- Bundled licensed sample photos and fonts locally. Added Playwright coverage for the landing page and route changes.
- Added a dark-first design system, local theme preference, accessible form controls, feedback components and overlays.
- Added a development-only component showcase and Playwright checks for keyboard controls, storage, focus and phone-width layouts.
- Initialized a React and strict TypeScript frontend with Vite, Tailwind CSS, ESLint and Prettier. Added local development and production build scripts.
- Added a responsive FrameStamp placeholder and installed Lucide React, React Router and JSZip.
- Documented the development workflow, product requirements, three planned releases, frontend architecture and testing guidance.
- Established directories for pages, components, hooks, state, image processing, shared types and tests.

### Fixed

- Revoke the temporary URL if starting a download throws. The summary now offers retry without showing a stale download link.

### Changed

- Separated pure tests from browser workflows and isolated the Playwright development server from the developer's Vite session.

- Moved the development-only component showcase to `/design-system`.
- Expanded the README with project status, the privacy model, setup instructions and documentation links.

## Release history

No versions have been released.
