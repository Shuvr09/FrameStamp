# FrameStamp

FrameStamp is a free, browser-based watermark editor for photographers. Add a text signature or transparent logo to a single photograph or an entire gallery. Preview each edit and download full-resolution copies without uploading your files or creating an account.

**V1.0 release candidate** · [Readiness report](docs/RELEASE_READINESS.md) · [Run locally](#local-development) · [Contribute](CONTRIBUTING.md)

![FrameStamp desktop workspace showing the local gallery, a watermarked mountain photograph, typography controls and export actions](docs/screenshots/editor.jpg)

[Home page](docs/screenshots/home.jpg) · [Phone editor](docs/screenshots/mobile.png) · [Sample photography credits](docs/ASSETS.md)

## Using the gallery

1. Choose **Add Images** or drop files onto the editor. JPEG, PNG and WebP files up to 50 MiB each are supported. Very large dimensions may exceed browser memory even within this limit.
2. Open a thumbnail to preview your watermark and inspect the original dimensions, format and size. On phones, use **Gallery** to access thumbnails.
3. Use checkboxes to select several photos independently of the preview. Remove one row, remove selected photos or clear the gallery. Cancel stops pending imports and keeps completed ones.

The gallery lives in memory. Confirm removals or cancel with Escape. Leaving through the editor's Home link asks for confirmation when a photo or logo is loaded. Reloading or navigating away clears the session. Download any copies you need first. Removing a photo never deletes the original file.

## Editing text

Open **Watermark → Text**. Press Enter for a new line. Choose typography, color, alignment, opacity, rotation, shadow and outline. The position grid places the whole block. Text alignment arranges lines within it. **Reset to defaults** restores the FrameStamp mark.

Font size is a percentage of the shorter photo edge. Long lines shrink to fit, so add line breaks for readability. The local font bundle includes Bangla. Other scripts, synthetic weights, italic styles and letter spacing can vary by browser. See [text layout and fonts](docs/ARCHITECTURE.md#text-layout-and-fonts).

## Using a logo

Open **Watermark → Logo** and choose a local PNG, JPEG or WebP file up to 50 MiB, or drop one onto the logo area. The checkerboard shows transparency. The logo keeps its proportions, including any transparent padding. Size controls the longest logo edge as a percentage of the shorter photo edge. Adjust opacity, rotation and the position grid to preview the result.

Switching tabs retains both sets of settings for this session. **Reset to defaults** keeps the current logo. **Replace logo** swaps it after validation. **Remove logo** clears the overlay. Remote links and SVG are unsupported.

## Positioning and sharing edits

- Drag the mark to move it, a corner to resize it or the circular handle to rotate it. Press Escape during a drag to cancel. Center guides snap each axis independently. Hold Alt to bypass snapping.
- Tab to **Watermark position** and use arrows for one original pixel or Shift + arrow for ten. The editing panel also offers size and rotation sliders and nine position presets.
- **Edge margin** reserves 0–20% of the shorter photo edge on each side, starting at 3%. Enable **Allow overflow** to move part of the mark outside the photo. This crops the outside portion.
- Choose **Before** to inspect the original and **After** to see the edited photo without selection handles while the comparison controls have focus. Changing a watermark returns to the edited view. Both views export the edited copy.
- Zoom is relative to **Fit**. When zoomed, drag the background or focus the viewport and use arrows to pan. Choose **Fit** to reset both. Tab to the selected placement preset and use arrows to change it. Home and End select the first and last presets.
- Edits are shared by default. Enable **This photo only** before making an exception. Turn it off to restore sharing. When exceptions exist, **Apply to all** replaces them with the active photo's settings, including both drafts. Checkboxes only affect gallery actions and export selection.
- Use the toolbar or Ctrl/⌘ + Z to undo and Ctrl/⌘ + Shift + Z to redo. Text entry keeps native undo. The session retains up to 50 changes.

## Exporting copies

1. Choose a format in the bottom toolbar or phone **Export** panel. Available encoders depend on the browser. JPEG and WebP offer quality controls. PNG is lossless. JPEG fills transparent areas with white.
2. **Export Photo** uses the active preview, **Export Selected** uses checked items and **Export All** includes the gallery. Each photo uses its own effective settings.
3. Review filenames. Leave **File name** blank to keep original stems or provide a common name for numbered copies. Edit or clear the default `_framestamp` suffix. FrameStamp disambiguates matching output names.
4. Start the export. One photo downloads as an image. Larger groups download as a ZIP. Archives can consume significant memory. Choose a smaller group size and start the next group after saving the previous one.
5. Check the summary. If the browser blocked a download, use the download link before closing or starting another group. **Retry failed** processes failed items only. Cancelling discards the current group after the pending operation finishes. Earlier downloads remain intact.

Exports redraw the original oriented pixels without copying original EXIF, GPS or IPTC metadata. The browser may add its own metadata. Check filenames and visible details before sharing. A ZIP includes entry names and timestamps.

## Privacy and workflow

The app loads static code, fonts and demo images from its host. It processes your photographs and logos locally with browser APIs. It has no upload endpoint, telemetry or account system. Only the theme preference is saved in local storage. Photos, logo drafts and undo history stay in memory for the editor session. A hosting provider can observe ordinary page and asset requests. Browser extensions and downloaded files are outside FrameStamp's control.

### Known limitations

- The full development suite targets Chromium. Production tests exercise a smaller workflow in Chromium, Firefox and WebKit. Phone tests emulate touch. Real devices and screen readers need separate verification.
- A small compressed file can expand into a very large canvas. Decode, encoding and ZIP creation are limited by available memory. Export fewer images per group. Closing the page loses unsaved edits.
- Only JPEG, PNG and WebP raster input is supported. RAW, HEIC, SVG, animated output, resizing, EXIF frames and metadata preservation are outside V1. Browser font rendering and canvas encoders vary.
- Watermarks are visible edits. They cannot prevent copying or guarantee anonymity.

### Release scope

| Release | Release scope                                                                                                                           |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| V1      | Import multiple photos, browse a gallery, position and customize text or logo watermarks, preview and export individually or in batches |
| V2      | Save brand presets, add EXIF frames, resize and compress, apply social profiles, manage metadata and handle larger batches              |
| V3      | Suggest placement and appearance, avoid faces, segment subjects and place watermarks behind them on device                              |

## Local development

Install Node.js with npm. Use Node 22.22+ on the 22.x line, 24.x or 26+. Local verification used Node 22.23.4 and npm 10.8.3. Clone the repository or extract its source, then run these commands from the directory containing `package.json`.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Visit `/` for Home, `/editor` for the workspace and `/about` for the project overview. The component showcase lives at `/design-system` in development only. Stop the server with Ctrl+C. For subsequent runs, use `npm run dev`.

Run `npm run build`, then `npm run preview` to inspect the production site locally. See [deployment instructions](docs/DEPLOYMENT.md) for static hosting, Vercel routing and release checks.

### Optional GitHub link

After confirming the official public repository, set `VITE_VERIFIED_GITHUB_URL` to its full HTTPS GitHub repository URL in `.env.local` or the build environment. Restart Vite or rebuild for changes to take effect. Only use a public URL. This value is bundled into the site. Without it the header omits GitHub and the footer shows a text placeholder.

## Project scripts

| Command                   | Purpose                                                    |
| ------------------------- | ---------------------------------------------------------- |
| `npm run lint`            | Run ESLint with zero warnings allowed                      |
| `npm run type-check`      | Check the application and Vite configuration               |
| `npm test`                | Run Vitest and the development browser suite               |
| `npm run test:unit`       | Run Vitest unit and integration tests                      |
| `npm run test:e2e`        | Exercise the app and component showcase in Playwright      |
| `npm run test:production` | Check the latest build in Playwright after `npm run build` |
| `npm run format:check`    | Check formatting with Prettier                             |
| `npm run format`          | Apply Prettier formatting                                  |
| `npm run build`           | Type-check and build into `dist/`                          |
| `npm run preview`         | Serve the latest production build locally                  |

Install browsers with `npx playwright install chromium firefox webkit`. The Chromium tests use installed Chrome by default. To match CI, set `PLAYWRIGHT_CHANNEL=chromium` in your shell. See [testing guidance](tests/README.md) for PowerShell, ports and coverage.

## Project guide

React and strict TypeScript provide the frontend. React Router handles navigation. Vite builds the site and Tailwind CSS handles styling. The component library uses Lucide React icons, native controls and Radix menus and tooltips. The browser's Canvas API creates thumbnails and draws watermarks. JSZip packages batch exports locally.

Pages in `src/pages` compose the workspace and reusable controls in `src/components`. Hooks in `src/hooks` manage browser resources and dispatch updates to gallery and history reducers in `src/state`. Pure geometry, canvas rendering and encoding live in `src/image-processing`. Preview and export share normalized placement and sizing. Export decodes the original file for each item in sequence.

- [Product requirements](docs/PRODUCT_REQUIREMENTS.md) describe the users, guarantees and release criteria.
- [Architecture](docs/ARCHITECTURE.md) explains where code belongs and how images move through the editor.
- [Design system](docs/DESIGN_SYSTEM.md) covers tokens, themes, component APIs and accessibility.
- [Asset credits](docs/ASSETS.md) records photograph sources and font licenses.
- [Roadmap](docs/ROADMAP.md) sequences the milestones.
- [Progress](docs/PROGRESS.md) records the current development state and checks.
- [Changelog](docs/CHANGELOG.md) collects unreleased changes and release history.
- [Agent instructions](AGENTS.md) define repository conventions for coding agents.

## License and credits

FrameStamp was developed by Suvra Chandra Das. The original code is available under the [MIT License](LICENSE). Preserve its notice when redistributing the software. See [asset credits](docs/ASSETS.md) for separate photography and font terms. Vite includes third-party dependency notices in `dist/licenses/dependencies.md`.
#   F r a m e S t a m p  
 