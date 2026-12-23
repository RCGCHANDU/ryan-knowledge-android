# Coding Standards & Pit-of-Success Guardrails

This document codifies structural standards for `ryan-knowledge-android` so classes of UI, content-rendering, search, and playback bugs are prevented by default rather than patched one-off.

## 1. Sub-Screen Top Bars & Window Insets
- **Rule:** Every sub-screen hosted inside `AppNavHost`'s root `Scaffold` **must** use `com.rcgchandu.ryanknowledge.ui.components.SubScreenTopBar` instead of calling Material3 `TopAppBar(...)` directly.
- **Why:** `AppNavHost` applies `Scaffold`'s `innerPadding` (including status bar insets) to `NavHost`. Calling raw `TopAppBar(...)` re-applies `TopAppBarDefaults.windowInsets`, creating a ~140px blank gap below the status bar.
- **Action budget:** Keep at most **2–3 visible icon actions** in a sub-screen top bar; place secondary actions in a `MoreVert` `DropdownMenu` so chapter/screen titles never get squeezed.

## 2. Human-Readable Display Text (No Raw Slugs or Unrendered Markup)
- **No raw slugs in UI:** Never interpolate `courseSlug`, `coursesJson`, or raw `targetType` (`micro_card`) directly in Compose `Text(...)`. Always resolve `courseTitle` from `catalogDao().getAllCourses()` (falling back to `DisplayTextFormatter.slugToTitle`) and format entity types via `DisplayTextFormatter.formatTargetType`.
- **No raw LaTeX in plain Compose text:** Any plain-text surface displaying curriculum text (TOC sheets, Search titles/snippets, Glossary definitions) must format strings through `DisplayTextFormatter.formatMathText(...)`.
- **Consistent formatting & pluralization:** Use `DisplayTextFormatter.formatPlaybackSpeed(...)` for all audio speed labels and `DisplayTextFormatter.pluralize(...)` (or `<plurals>`) for counts.

## 3. WebView Content & Navigation
- **Same-document hash links:** Android Chromium WebView does not reliably invoke `shouldOverrideUrlLoading` for `#/course/...` or `#/labs/...` hash navigations on `shell.html`. All reader WebViews (`ChapterReaderScreen`, `MicroCardWebView`) must attach `ReaderBridgeHelper.attach(...)` and let `reader.js` forward hash routes over `RkrBridge`.
- **Embedded content directives:** Compose chapter HTML must pass through `ChapterHtmlPreprocessor.preprocess(rawHtml, courseSlug)` before rendering so `<!-- LAB:... -->` and `<!-- QUIZ_START -->...<!-- QUIZ_END -->` directives render as interactive widgets without leaking raw comment text or spoiling quiz answers.

## 4. Search & FTS4 Safety
- SQLite FTS4 (`unicode61`) strips punctuation (`+`, `#`, `.`). Queries matching `Fts4QuerySanitizer.requiresLiteralMatch(query)` (such as `C++`, `C#`, `.NET`) must route to `SearchDao.searchLiteral(...)` instead of collapsing to single-character prefix queries (`C*`).
- FTS snippets must use non-printable sentinel delimiters (`\u0001` / `\u0002`) parsed into Compose `AnnotatedString` highlight spans—never raw `[` / `]` brackets rendered literally.

## 5. Audio & Offline Sync
- `TtsPlayer.handleSetPlaybackParameters` must preserve `currentIndex` and guard chunk playback bounds so speed adjustments never reset queue position.
- `DeltaSyncManager` must map HTTP 404 to a clear user-facing status without mutating existing overlay files or `installed_manifest`.

## 6. No Workarounds
Fix root causes in shared domain/UI primitives and add a fast JVM/Robolectric unit test for every bug fix so regressions fail CI immediately.
