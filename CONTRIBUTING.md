# Contributing to FrameStamp

Start with the [product requirements](docs/PRODUCT_REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md) and [roadmap](docs/ROADMAP.md). For a substantial change, describe the user problem, proposed scope and test plan before implementation. Keep pull requests focused.

## Run locally

Use Node.js 22.22+ on the 22.x line, 24.x or 26+ and npm. From the project root, install locked dependencies and the Playwright browsers.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run dev
```

Use `PLAYWRIGHT_CHANNEL=chromium` for Playwright's installed Chromium build. In PowerShell run `$env:PLAYWRIGHT_CHANNEL = 'chromium'`. In Bash run `export PLAYWRIGHT_CHANNEL=chromium`. See [test setup](tests/README.md) for the system Chrome alternative and individual suites.

## Protect the local workflow

- Keep photo and logo bytes, filenames, metadata, previews and output off the network and out of logs. Never attach private client files to issues, tests or screenshots. Reproduce problems with synthetic or licensed samples.
- Keep originals read-only. Reuse the same normalized geometry for preview and full-size export. Document any change to orientation, alpha, metadata or output naming.
- Keep UI and browser job ownership separate from drawing calculations. Release URLs, bitmaps and canvases on success, failure, cancellation, replacement and unmount.
- Preserve strict TypeScript, keyboard operation, responsive layouts, visible focus and reduced motion. Explain any new dependency and its bundle or privacy impact.

## Before opening a pull request

```sh
npm run format:check
npm run lint
npm run type-check
npm test
npm run build
npm run test:production
npm audit --audit-level=high
```

Add a regression test for a fix. For rendering changes, reopen an actual download, compare its dimensions and placement with the preview and check browser network activity. Check phone, tablet and desktop layouts for UI changes.

Include a summary, reproduction or verification steps, commands and results, limitations and relevant screenshots. Update [Unreleased](docs/CHANGELOG.md#unreleased), [progress](docs/PROGRESS.md) and any affected documentation. Keep lockfile changes intentional. Exclude generated builds, browser artifacts, credentials and local settings.

## Reporting issues

Share the browser version, operating system, steps, expected behavior and actual behavior. Describe dimensions and file type without exposing personal information. For a security or privacy issue, use the repository's private vulnerability reporting channel if enabled. Avoid posting sensitive details publicly.

Original code contributions use the project's [MIT License](LICENSE). Identify third-party material and include its source and permission terms in [asset credits](docs/ASSETS.md).
