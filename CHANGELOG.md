# Changelog

Notable changes to Canvas Toolkit are recorded here. This history was reconstructed from Git; older entries summarize development milestones rather than every commit.

The current release candidate is **1.0.0-rc.1**. Its date records preparation in this repository, not a verified npm publication date. The older 0.9.0 entry remains a reconstructed repository milestone.

## Unreleased

### Changed

- Expanded all 196 exported class overviews with practical usage, ownership and behavior details, related-class links and five additional compiled examples. Corrected the CTextBrowser overview to describe its actual link interaction without claiming navigation history.

## 1.0.0-rc.1 — 2026-11-30

First release candidate for 1.0. The entries below cover changes since the 0.9.0 repository baseline. Device checks for the on-screen keyboard on iOS and Android and Safari on macOS remain outstanding.

### Added

- A public API stability and versioning policy in `README.md`, defining the compatibility guarantees planned for version 1.0 and later.
- Package entry-point exports for public enums, style options, extension bases and signature types, including echo modes, validators, icons, layouts, delegates and animation configuration.
- A strict TypeScript consumer check against the packed library, plus validation that public declaration signatures do not require unexported named types.
- Optional `wrap` argument to `CApplication.focusNextWidget(forward, wrap)`. Direct calls retain circular traversal by default; pass `false` to stop at the end of the sequence.
- Reproducible TypeDoc configuration, user guides and a separate documentation maintenance guide in `CONTRIBUTING.md`.
- Standalone API examples with explicit imports and typed context, plus practical Signals and slots and Model/View guides.
- CI checks for documentation summaries, example compilation, inherited signals and exclusion of internal APIs. Run `npm run docs:check` locally.

### Changed

- `CBoxLayout` allocates extra space to positive stretch factors before zero-stretch siblings. A stretched item with a `Fixed` size policy keeps its preferred widget size while its layout cell can grow. Existing layouts may change: for example, two 50-pixel items in 300 pixels with stretch factors 3 and 0 now receive widths 250 and 50 instead of 200 and 100. Review layouts that relied on zero-stretch items sharing surplus space.
- Renamed the rich-text weight type in `gui/CTextCharFormat` to `CTextFontWeight` to distinguish it from the numeric `CFontWeight` enum. This type is now exported from the package entry point; source imports of the old rich-text type name need updating.
- Canvas elements receive `tabindex="0"` if no tabindex is configured. Explicit tabindex values are preserved.
- Tab and Shift+Tab can leave the canvas at the ends of the normal widget sequence. Keyboard re-entry selects the first or last eligible widget according to direction. Modal dialogs and popups retain circular traversal.
- API reference pages show inherited members and a Signals group, hide `@internal` members and omit unused-parameter underscores from rendered signatures.

### Removed

- Removed `CPainter.setFillStyle()` and `CPainter.setStrokeStyle()`. Use `setBrush()` for filled shapes and `setPen()` for text, lines and outlines. Update custom painting code before upgrading.

### Fixed

- `CDialog.open()` and `exec()` initialize unset dimensions from the content size hint, including height-for-width, within minimum and maximum bounds before centering. Existing positive dimensions are retained within those bounds.
- `CScrollArea` reports a preferred size from its content and frame, including width-dependent content height, so automatically sized dialogs reserve space for scrollable content.
- Non-focusing completion popups no longer block typing, deletion or clipboard operations in their original editor. Focusing popups and modal boundaries continue to restrict input.
- Typing and shortcuts in external HTML editors no longer modify the focused CT widget or prevent the HTML control's normal input handling.
- External HTML buttons and links retain their keyboard interactions without also activating CT controls.
- Clipboard events from external HTML controls are left to the browser, including controls inside Shadow DOM.
- Clicking the canvas transfers DOM focus from a focusable wrapper or external control even when EditContext is unavailable.
- Pasting plain text into CT works when WebKit provides clipboard text with an empty MIME-type list. Empty clipboard text does not insert stale cached data or erase the current selection.
- Touch scrolling can continue in an outer scroll area when the inner scroll area reaches its boundary.
- Removed generated placeholder comments and corrected API descriptions and example assumptions.

## 0.9.0 — repository milestone, 2026-11-15

This baseline corresponds to commit `d5c91a9`, which changed the package version from 0.1.0 to 0.9.0. It consolidates the earlier development history.

### Added

- Qt-inspired canvas widgets, object ownership, typed signals, layouts, menus, toolbars, dialogs, dock panels and main windows, with no runtime package dependencies.
- Item models, selection models, sorting and filtering proxies, SQL table adapters and relational models.
- Virtualized table, list and tree rendering, with large-data demonstrations including 100,000-row tables and lists.
- Table range selection, Ctrl-click selection, TSV clipboard operations, paste, cut, cell editing and undo/redo through proxy models.
- Grapheme-aware text editing and native text input through EditContext where supported, including emoji input.
- Box, grid, form and flow layouts, layout alignment, spacer items and responsive form stacking.
- Keyboard navigation for splitter handles, tab headers and toolbox sections; collapsible group boxes and label buddies.
- `CUploadWidget` for file selection and external file drops, with type filters, duplicate prevention and file-count limits. Uploading remains an application action.
- Push-button icons with configurable placement and standard OK/Cancel button icons.
- Tag editing and completion, rating controls, breadcrumb navigation, split buttons, busy indicators and local loading overlays.
- Animation values and keyframes, easing curves, loop and direction controls, property animation and sequential/parallel groups.
- Splash screens, an image viewer, wizard dialogs, settings storage, live theme switching and responsive HiDPI canvas sizing.
- Custom paint-device support in `CApplication`.
- Full-viewport application and Multiplication Cover-Up examples, package import smoke tests and a GitHub Actions verification workflow.

### Changed

- Renamed `CApplication.startUpdates()` to `run()` and removed the old name. Applications using the earlier development API must update their calls.

### Fixed

- Focus restoration after closing modal and non-modal dialogs, including nested dialog scopes.
- Hidden and disabled subtrees no longer receive input; Tab navigation can resume from a hidden control's previous position.
- Disabled controls no longer pass clicks through to their parents.
- Nested wheel scrolling passes unused movement to outer scroll areas at boundaries; Shift+wheel supports horizontal scrolling.
- Dialog button-box response handling.

[Changes since the 0.9.0 repository baseline](https://github.com/BojanKverh/CT/compare/d5c91a9..HEAD) · [0.9.0 repository baseline](https://github.com/BojanKverh/CT/commit/d5c91a9)
