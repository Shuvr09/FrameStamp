# Deploying FrameStamp

FrameStamp builds to a static site at the domain root. It needs no application server, database, API credentials or storage service. The [CI workflow](../.github/workflows/ci.yml) only verifies changes. Publication requires explicit release approval.

## Verify the candidate

1. Follow [Contributing](../CONTRIBUTING.md) to install locked dependencies, install browsers, set the browser channel and run all checks from a clean checkout. CI uses Node 22.x, read-only repository access and the [Playwright CI setup](https://playwright.dev/docs/ci).
2. Inspect `dist/` for the HTML entry point, hashed JavaScript and CSS, local fonts and sample photos, favicon and licenses. The editor should stay in a separate chunk. Never publish the project root, test reports or local environment files.
3. Run `npm run preview`. Visit the printed URL and reload `/about` and `/editor` directly. Preview checks exercise the local build. Hosting-provider routing still needs its own check.

## Vercel configuration

After authorization, use the project root as the Vercel root with the Vite preset. Connecting a Git provider can start deployments. Review deployment triggers before linking a repository.

| Setting                 | Value                                                                          |
| ----------------------- | ------------------------------------------------------------------------------ |
| Node.js                 | 22.x, at least 22.22                                                           |
| Install command         | `npm ci`                                                                       |
| Build command           | `npm run build`                                                                |
| Output                  | `dist`                                                                         |
| Optional public setting | `VITE_VERIFIED_GITHUB_URL` only after confirming the official HTTPS repository |

The [rewrite](../vercel.json) follows [Vercel's Vite SPA guidance](https://vercel.com/docs/frameworks/frontend/vite). On another static host, serve real files first and fall back to `/index.html` for browser routes. Revalidate the HTML entry on updates and cache fingerprinted assets separately.

Keep injected analytics, preview toolbars and third-party scripts disabled on the editor. Never put secrets into Vite client variables. Use HTTPS. Keep the [original code license](../LICENSE), dependency notices and [asset licenses](ASSETS.md) with redistributions.

## Authorized preview and release

- Verify the same candidate and build settings intended for production. Check direct requests and reloads on `/`, `/editor` and `/about`. Check the favicon, font and module URLs return the correct file types. Confirm `/design-system` shows the public missing-page view.
- With browser extensions disabled, open Network and wait for the editor to load. Import synthetic files, edit text and a logo, export one PNG and a ZIP. Inspect requests, including WebSockets. Reject any transfer of file contents, names or derived information. Check keyboard focus, phone sheets and the downloaded pixels. Repeat on the intended devices.
- Record evidence and outstanding gaps in the [readiness report](RELEASE_READINESS.md). After final approval, update the package and lockfile versions together, date the changelog, rerun checks and promote only the verified build. Version control and publication are separate authorized actions.
- If a regression affects privacy, data integrity or downloads, stop promotion. Withdraw the affected build or restore the previous known-good deployment if one exists. Repeat the same hosted checks after recovery.
