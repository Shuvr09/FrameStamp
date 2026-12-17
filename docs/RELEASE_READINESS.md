# FrameStamp V1.0 release readiness

**Candidate 1.0.0-rc.1 · 17 December 2026 · Windows**

**Local checks passed. Public release pending.** No unresolved local blocker was identified in the tested workflows. The hosted workflow, Vercel routing and deployed privacy behavior remain unverified. No commit, remote, tag or deployment was created. This report describes the local working tree without a commit hash.

## Verification results

The local environment used Node 22.23.4, npm 10.8.3, TypeScript 6.0.3, Vite 8.4.4, Vitest 5.1.2 and Playwright 1.66.0. The CI browser setting was `PLAYWRIGHT_CHANNEL=chromium`. Browser tests used synthetic input. Documentation screenshots use [bundled demonstration photographs](ASSETS.md).

| Check                     | Result            | Evidence                                                                                                                                                |
| ------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Locked install            | Pass              | `npm ci` in an isolated directory with the candidate manifests. `npm ls --depth=0` resolved the direct packages.                                        |
| Static checks             | Pass              | `npm run lint`, `npm run type-check`, `npm run format:check`. Strict checking includes both test runners.                                               |
| Vitest                    | 18 passed         | `npm run test:unit` covers geometry, rotation, text layout, validation, gallery and history integration, filenames, formats and grouping.               |
| Development browser suite | 53 passed         | `npm run test:e2e` using Playwright Chromium and again with installed Chrome 158. `npm test` combines this suite with Vitest.                           |
| Production build          | Pass              | `npm run build` produced a static site with separate editor assets and local license notices.                                                           |
| Production browser suite  | 6 passed          | `npm run test:production` exercised the same workflow at 375 × 812 with touch emulation and 1440 × 900 in Chromium 160, Firefox 162 and WebKit 27.2.    |
| Dependency audit          | Pass              | `npm audit --audit-level=high` and `npm audit --omit=dev` both reported zero known vulnerabilities at check time.                                       |
| Configuration             | Local checks only | Parsed workflow YAML and Vercel JSON, checked npm script references and the fallback destination. Tested direct loads and reloads through Vite preview. |

## Coverage and findings

| Area                | Observations                                                                                                                                                                                                                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Input and gallery   | Picker and drop, JPEG, PNG and WebP, mixed valid and invalid files, type and size checks, corrupt data, portrait, landscape, square, EXIF orientation, duplicate filenames, removal and cancellation.                                                                                                                                      |
| Editing             | Text and transparent logos, multiline and Bangla text, style controls, alpha, placement presets, snapping, rotation, drag, resize, zoom, pan, Before and After, undo, redo, photo overrides and Apply to all.                                                                                                                              |
| Delivery            | Actual JPEG, PNG, WebP and ZIP downloads reopened in Chromium. Checked signatures, oriented dimensions, pixels, alpha, unique names, ZIP CRC, group splitting, failed encodes, retries and cancellation. A synthetic EXIF orientation segment was absent from the re-encoded JPEG.                                                         |
| Production workflow | Reached Home and About, verified the icon and exclusion of the development route, reloaded the editor and imported two same-name images and a damaged PNG. Switched from text to a logo, nudged by keyboard, downloaded one PNG and a ZIP. Compared single and archived bytes, dimensions, logo placement and input bytes.                 |
| Privacy             | During the production scenario, monitored HTTP(S) requests on the browser context and WebSockets on the page. Observed no off-origin requests during loading, no HTTP(S) requests after editor readiness through export, and no WebSockets. Input files remained byte-identical. This covers the exercised paths on the local build.       |
| Usability           | Keyboard, reduced motion, focus return, confirmation dialogs, phone panels, emulated touch and narrow layouts. Development layout checks include 375, 768, 1024 and 1440 pixels.                                                                                                                                                           |
| Resource ownership  | Reviewed thumbnail and fallback decoder URLs, preview and logo surfaces, history, export and download ownership. Tests cover stale decodes, cancellation, replacement, removal, unmount and encoder failure. The summary retains one download URL until a new run or close. This is lifecycle verification without peak heap measurements. |

## Failures and resolutions

No final test failures or skipped cases in the three configured suites.

- A regression test reproduced a stale recovery link after initiating a download threw. The hook now revokes the failed URL immediately and publishes the recovery link only after the click returns. The test verifies revocation and a real retry download.
- An existing Vite developer session prevented a second dev server from starting. Playwright now uses its own port, mode and dependency cache. The original developer session was left running.
- Moving the gallery integration test to the Node TypeScript project exposed a missing explicit type-import extension. Fixed it and reran the build.
- The initial production assertion assumed a 20% logo while the control used its default. The test now sets 20% explicitly and checks the exact exported bounds after the keyboard adjustment.

## Code, dependency and bundle review

Strict unused checks and ESLint passed. Source inspection found no production console logging, telemetry client, explicit TypeScript `any` or type suppressions. No runtime package was added for testing. `npm outdated --depth=0` reported available updates including React Router, Radix, Lucide, Node types and a TypeScript major version. Keep upgrades separate from this tested lockfile. An audit only covers known advisories.

| Vite asset             | Raw kB | Gzip kB |
| ---------------------- | -----: | ------: |
| Entry JavaScript       | 341.02 |  110.19 |
| Lazy editor JavaScript | 162.38 |   50.67 |
| Entry CSS              |  32.52 |    8.10 |
| Editor CSS             |  24.33 |    5.28 |

Vite reported these chunk sizes. They exclude images, fonts, HTML and license files. They are not timing or memory measurements. JSZip was present in the editor chunk only. No source maps or development showcase route appeared in the output. The emitted FrameStamp license matched the source file by SHA-256. The build also includes font and dependency notices.

## Untested areas and remaining limitations

- GitHub Actions on Ubuntu and an actual Vercel deployment. Run the [hosted checklist](DEPLOYMENT.md#authorized-preview-and-release) after authorization. No official repository URL was configured.
- Physical phones, OS file pickers, screen readers and Safari on Apple hardware. Playwright WebKit covers a browser engine. Firefox and WebKit ran the production PNG and ZIP scenario only. The full format and failure matrix ran in Chromium.
- Repeated long sessions, memory-pressure failures and very large archives. Compressed input is capped at 50 MiB per file. Canvas limits may be reached earlier. ZIP data accumulates in memory. Prefer smaller groups. Cancellation waits for pending native or ZIP work.
- Encoders and font support vary. The app draws pixels into new files and does not copy source metadata. Encoders can add their own metadata. Visible details, filenames and ZIP timestamps can still identify a subject.
- No independent security review or accessibility certification. Browser extensions and host-injected scripts fall outside the local network test.

## Manual verification

Run the [local setup](../README.md#local-development) and [test commands](../CONTRIBUTING.md#before-opening-a-pull-request). Open the production preview with Network recording. Import a portrait and a landscape with the same name plus a damaged file. Confirm only valid photos appear. Try both watermark modes, keyboard movement and a per-photo edit. Apply to all, undo and redo. Compare Before and After. Download one image and a ZIP, reopen both and verify dimensions, placement and unique names. Cancel a separate batch. Repeat on a phone layout and confirm no photo-related traffic. Record the browser, device and any deviations before promotion.
