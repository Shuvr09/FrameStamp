# Working on FrameStamp

These instructions apply throughout the repository. FrameStamp is a free browser-based photography tool. Keep each change within the developer's requested milestone.

## Before editing

1. Check the working tree, applicable instructions, [progress](docs/PROGRESS.md), and the implementation you will touch. Preserve existing user changes.
2. Read the relevant [requirements](docs/PRODUCT_REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), and [roadmap](docs/ROADMAP.md). Planned work is not authorization to implement it.
3. Present a short plan for complex changes. Explain significant trade-offs and flag any conflict with the privacy or original-file guarantees before proceeding.

## Protect photographers and their originals

- Process photographs, logos, metadata, previews, masks and exports on the user's device. Never send them to remote APIs, analytics, logs, crash reports or external AI services. Keep filenames and object URLs out of telemetry.
- Use local file inputs and browser APIs. Avoid network-dependent assets in the editing path. Never add a server fallback for a failed local operation.
- Treat input files as read-only. Create new output files, preserve the original oriented pixel dimensions by default and require an explicit choice to change them. Never export from a reduced preview.
- Keep photo data in memory for the active session. Any future preset persistence must be explicit, local and limited to the settings or assets the user chooses to save.
- Give each object URL, bitmap and canvas an owner. Revoke unused URLs, close bitmaps and release canvas backing storage when finished. Cover replacement, removal, cancellation, failure, stale results and unmount.

## Build incrementally

- Keep TypeScript strict. Prefer precise types and narrow unknown values at boundaries. Avoid `any`, unchecked assertions and type suppressions.
- Keep React responsible for interaction and presentation. Keep geometry, rendering and encoding in [image processing](src/image-processing/), independent of React. Use the same geometry for preview and export.
- Store normalized watermark center coordinates relative to the oriented photograph. Convert to pixels at render time. See the [coordinate contract](docs/ARCHITECTURE.md#watermark-geometry).
- Start with local state. Introduce shared state, abstractions or dependencies only for a demonstrated need. Keep each change reviewable and avoid unrelated refactors.
- Use semantic HTML, labeled controls, visible focus, keyboard alternatives to gestures, clear error feedback and responsive layouts. Keep the photograph the visual focus.
- Add meaningful tests with new core behavior and regression tests for fixes. Use synthetic or redistributable fixtures without personal metadata. Never put private photographs into the repository.

## Finish each milestone

1. Run `npm run lint`, `npm run type-check`, `npm run format:check`, the applicable automated tests and `npm run build`. Check available scripts in [package.json](package.json). Until a test command exists, document any targeted checks and the remaining gaps.
2. For user-facing changes, check keyboard and narrow-screen use. For image changes, verify dimensions, preview/export placement, resource cleanup and the absence of photo-related network traffic.
3. Update [progress](docs/PROGRESS.md) with current state, results and open issues. Record meaningful changes under [Unreleased](docs/CHANGELOG.md#unreleased). Update requirements, architecture, roadmap and setup instructions when their decisions change.
4. Summarize features, files, decisions, commands, actual results, limitations, manual verification and a suggested commit message. Never invent measurements or report skipped checks as passing.
5. Do not commit, push or deploy without an explicit user request.
