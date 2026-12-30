# 0002. Render and Sanitise Repository READMEs Client-Side with marked and DOMPurify

- Status: accepted
- Date: 2026-12-30

---

## Context

`unwreck-api` returns repository READMEs as raw Markdown (`readmeMarkdown`) with relative links and image paths already rewritten to GitHub URLs. Real GitHub READMEs mix GitHub Flavoured Markdown (tables, fenced code blocks, task lists) with raw HTML such as `<details>`, `<summary>`, and aligned `<img>` badges.

Rendering arbitrary HTML directly into the Vue DOM with `v-html` creates a stored XSS path on `unwreck.dev` through any synced repository README. We need a clear boundary for where Markdown is converted to HTML, how unsafe markup is stripped, and how rendered output stays compatible with a strict Content Security Policy (`script-src 'self'`, `style-src 'self'`).

---

## Options Considered

1. **Client-side parsing with `marked` and sanitisation with `DOMPurify`**:
    - _Pros:_ Keeps `unwreck-api` responses presentation-agnostic so raw Markdown stays reusable for full-text search, plain-text views, and other consumers. `marked` is small, synchronous, zero-dependency, supports GFM and raw HTML out of the box, and stays isolated behind a single utility module. `DOMPurify` relies on the browser's real HTML parser rather than fragile regexes and runs cleanly in Vitest with `jsdom`.
    - _Cons:_ Adds `marked` and `dompurify` to the client bundle, shifts parsing onto the visitor's browser, and requires explicit sanitiser rules backed by a strict CSP as defence in depth.
2. **Server-side rendering in `unwreck-api` with `unified`/`remark` and `rehype-sanitize`**:
    - _Pros:_ Ships zero Markdown or sanitisation JavaScript to the browser and makes pre-rendered HTML available directly from the API.
    - _Cons:_ Couples `unwreck-api` JSON payloads to HTML markup and frontend presentation choices, adds a large plugin tree to the backend, and requires re-rendering or invalidating stored HTML whenever markup rules change.
3. **Client-side Markdown with raw HTML disabled**:
    - _Pros:_ Shrinks the XSS surface because raw HTML tags are escaped as plain text.
    - _Cons:_ Breaks legitimate GitHub README formatting that depends on raw HTML, especially collapsible `<details>`/`<summary>` sections and HTML `<img>` badges.
4. **Do nothing (render parsed HTML directly with `v-html` without sanitisation)**:
    - _Pros:_ Zero extra sanitisation code or dependency weight.
    - _Cons:_ Unacceptable security risk—any `<script>`, `<iframe>`, `javascript:` URL, or inline event handler in a synced README would execute in visitors' browsers.

---

## Decision

We will keep `unwreck-api` returning URL-rewritten raw Markdown and handle both Markdown parsing and HTML sanitisation in `unwreck-web`. A dedicated utility (`src/utils/renderReadme.ts`) parses Markdown synchronously with `marked` and sanitises the resulting HTML through an isolated `DOMPurify` instance before it ever reaches `v-html` in `readmeRenderer.vue`.

The sanitiser restricts output to the HTML profile (disabling SVG and MathML), enables DOM-clobbering namespace isolation (`id` and `name` prefixing), and disallows `data-*` attributes as well as untrusted `class` values (retaining only `language-*` tokens on `<code>`). It allows images, `<picture>`/`<source>`, links, tables, `<details>`/`<summary>`, disabled task-list checkboxes, and code blocks while explicitly stripping `<script>`, `<iframe>`, `<style>`, `<object>`, `<embed>`, `<form>`, media and interactive controls, inline event handlers, `javascript:` URLs, and inline `style` attributes (for CSP compatibility). External and protocol-relative links receive `target="_blank"` and `rel="noopener noreferrer"` while non-external links have `target` and `rel` removed. Interactive UI controls such as code-block copy buttons and keyboard-focusable scroll wrappers are attached post-render inside the Vue component rather than permitting untrusted `<button>` elements or `tabindex` attributes through `DOMPurify`. A strict `Content-Security-Policy` header provides a second layer of defence.

---

## Consequences

- **What gets easier:** `unwreck-api` stays free of frontend HTML concerns, README rendering and XSS stripping can be unit tested directly with Vitest + `jsdom`, and swapping `marked` for another parser later only touches one file.
- **What gets harder:** Visitors download and run `marked` and `DOMPurify` in the browser, and any future HTML feature (such as heading anchor IDs) must be explicitly checked against the `DOMPurify` config and CSP.
- **When to revisit:** If we later adopt a heavy client-side syntax highlighter (such as Shiki) that noticeably bloats the bundle, or if crawler indexing requires server-side prerendering of repository dossier HTML.
