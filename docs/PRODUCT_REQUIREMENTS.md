# FrameStamp product requirements

FrameStamp will help photographers prepare shareable copies of their photographs without giving a third party access to the originals. The editor is free and runs in the browser. V1 is a release candidate. V2 and V3 describe future work. See [progress](PROGRESS.md) for what works today.

## Who it serves

| User                               | Job to complete                                     | What matters most                                                           |
| ---------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------- |
| Freelance and event photographers  | Prepare a gallery of proofs for a client            | Consistent branding across mixed orientations and predictable batch output  |
| Portrait and wedding photographers | Share selected work while protecting client privacy | Local processing, control over sensitive metadata and unobstructed subjects |
| Enthusiasts and social creators    | Prepare photos for several publishing formats       | Fast visual feedback, clear output dimensions and reusable settings         |

## Guarantees across releases

- **Local processing.** Selecting files imports them into the browser. Never upload photos, logos, previews, metadata, image-derived data or exports. No account or cloud processing is required.
- **Originals stay intact.** Every export creates a separate copy. Preserve oriented source pixel dimensions by default. Show the resulting dimensions before any resize, profile or frame changes them. Resolution and file size are different properties.
- **Predictable results.** The preview and export must agree on placement and proportions. A scaled preview is acceptable. Never silently lower export resolution to avoid a device limit.
- **Accessible editing.** Provide labeled controls and visible keyboard focus. Support keyboard, pointer and touch interaction. Offer a non-drag way to position a watermark. Make status and errors available to assistive technology.
- **Recoverable failures.** Identify affected files and explain the next action. A failed import or export must leave other valid items usable. Let users stop long-running work and release resources.

## V1 — Watermark and export

The first useful workflow is to select a set of photographs, preview branding on individual images and download the finished copies.

The initial gallery accepts JPEG, PNG and WebP files up to 50 MiB each through the picker or drag and drop. Browser decoding must succeed. Users can cancel pending imports, browse without disturbing checkbox selection and clear their session without changing files on disk.

Confirm gallery removals and warn before leaving a populated editor via its Home link. Before and After comparison must preserve zoom and pan. Export always uses the edited settings.

The active preview updates as users customize a shared text or logo watermark. Each photo can override shared settings. Users can restore sharing or apply the active settings to all photos. Undo and redo include scope changes and treat a drag as one step. Text supports Unicode including Bangla, font selection, weight, style, relative size, tracking, color, alignment, opacity, rotation, shadow, outline, nine placement presets and reset. Users can clear a draft to see the photo alone. Final text rendering requires nonempty text.

Logo mode accepts a local PNG, JPEG or WebP using the same size and validation rules as the gallery. It preserves transparency and aspect ratio, supports replacing and removing the logo, and keeps its own size, opacity, rotation and placement settings. Switching modes retains each draft. SVG and remote logo URLs are unsupported.

The engine can produce full-resolution JPEG, PNG and WebP Blobs where the browser supports the encoder. PNG and WebP keep transparency. JPEG uses a white background. Unsupported output must fail with a clear error. Download the active photo, checked photos or the entire gallery. Review filenames and metadata behavior, split large batches and retry failed files. Single files download directly. Multi-photo groups use ZIP. Export re-encodes pixels without copying source EXIF or GPS data. The browser may add its own metadata.

| Capability               | Acceptance criteria                                                                                                                                                        |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multiple image import    | A single selection accepts multiple local files. Unsupported or damaged files receive individual errors while valid files remain available.                                |
| Image gallery            | Show thumbnails, identify the active photo and allow selection and removal. Two files with the same name remain distinct. Removing the last item restores the empty state. |
| Text and logo watermarks | Users can enter text or select a local logo. Preserve logo proportions and transparency. A missing or invalid watermark produces actionable feedback.                      |
| Customization            | Users can adjust size, opacity and position, plus text appearance such as color and font. The controls reflect the settings used for export.                               |
| Live preview             | Editing a setting updates the active preview without a download. Rapid image switching cannot display a previous photo's late render.                                      |
| Interactive positioning  | Move, resize and rotate with pointer, touch or keyboard controls. Support center snapping, margins, optional overflow and zoom-independent geometry.                       |
| Individual export        | Export the active photograph as a new file. Reopening the result confirms its oriented dimensions and the previewed watermark placement.                                   |
| Batch export             | Apply the chosen settings to the intended set. Preserve each source's dimensions, prevent filename collisions and report successes, failures and cancellation.             |

**V1 acceptance scenario.** Select a landscape and a portrait with the same filename plus a corrupt file. Remove the invalid item if present. Try both watermark modes, adjust placement with the keyboard, export one photo and then export both. Verify distinct outputs, correct orientation, unchanged input bytes and no photo-related network requests.

## V2 — Reusable settings and output control

| Capability                   | Acceptance criteria                                                                                                                                                                    |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Saved brand presets          | Explicitly save, apply, update and delete local presets. Explain which settings and logo assets persist. Never save source photos in a preset.                                         |
| EXIF photography frames      | Choose camera or exposure fields to display in a frame. Handle missing fields gracefully and show exactly what becomes visible in the pixels.                                          |
| Compression and resizing     | Show output dimensions and relevant quality options. Respect aspect ratio by default and make any size change explicit.                                                                |
| Social media export profiles | Preview the target dimensions and fit or crop behavior before applying a profile. Allow the user to return to original dimensions.                                                     |
| Metadata privacy controls    | Show which metadata will be retained or removed, including location information. Verify the output file. Removing embedded metadata does not erase text drawn into a frame.            |
| Large-batch performance      | Measure representative workloads, bound concurrent decodes and renders, show progress and allow cancellation. Document tested limits and offer a smaller batch when resources run low. |

## V3 — Optional local placement assistance

| Capability                  | Acceptance criteria                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Intelligent positioning     | Suggest a location that avoids visually important areas. Users can accept, move or dismiss it.                                  |
| Adaptive appearance         | Suggest a legible appearance based on the local background. Preserve manual overrides.                                          |
| Face-aware placement        | Avoid detected faces when possible. Do not identify people or persist face data.                                                |
| Subject segmentation        | Generate a temporary local mask and let the user inspect it. Fall back to manual editing when analysis fails or is unavailable. |
| Behind-subject watermarking | Preview and export the same occlusion using the mask. Allow a return to ordinary foreground placement.                          |

V3 assistance must be optional. Inadequate hardware, unavailable models or low confidence must leave the manual workflow usable. Remote inference is outside scope.

## Decisions still open

Document tested device limits before release and verify each browser’s metadata behavior. Do not promise metadata preservation, removal or universal format support until verified.

Remote storage, account management, server-side conversion and a general-purpose photo retouching suite are outside the planned releases. See the [roadmap](ROADMAP.md) for delivery order.
