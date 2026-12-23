# MikroLit

**Syntax highlighting in ~6 kB — zero dependencies, no WASM, XSS-safe.**

[![npm version](https://img.shields.io/npm/v/mikrolit.svg)](https://www.npmjs.com/package/mikrolit)
[![bundle size](https://img.shields.io/bundlephobia/minzip/mikrolit)](https://bundlephobia.com/package/mikrolit)
![Build Status](https://github.com/mikaelvesavuori/mikrolit/workflows/build/badge.svg)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

---

- Shiki-inspired output, without TextMate grammars or WASM — a purpose-built stateful tokenizer
- Highlights **JavaScript, TypeScript, HTML, CSS, JSON, Markdown, Bash, YAML and plain text** out of the box
- **Embedded languages**: JavaScript/CSS inside `<script>`/`<style>`, fenced code blocks in Markdown — highlighted recursively
- **Themeable** — three built-in themes, custom themes as plain objects, and dual `light-dark()` stylesheets that flip with `color-scheme` — no re-render, no flash
- **6 kB gzipped** for everything (core engine ≈ 1 kB). Zero runtime dependencies
- XSS-safe by construction: every byte of input is entity-escaped, unmatched text stays plain
- Inline styles *or* class names + a `generateCSS()` you fully own
- Line numbers, highlighted lines, start lines
- Bring your own themes and languages — a language is a plain object, not a plugin SDK

## Installation

```bash
npm install mikrolit -S
```

## Usage

### Quick start

```typescript
import { highlight } from 'mikrolit';

const html = highlight('const answer = 42; // the answer', { lang: 'js' });
// <pre class="mikrolit" tabindex="0" style="background:#1a1a1a;color:#fafafa;..."><code>
//   <span style="color:#ff7b72">const</span> answer <span style="color:#ff7b72">=</span> ...
// </code></pre>
```

That's the whole API for 90% of use cases: pass code, pass a language, get safe HTML.

### Languages

`javascript` (`js`, `mjs`, `cjs`) · `typescript` (`ts`, `mts`, `cts`) · `html` (`html`, `htm`, `svg`, `xml`) · `css` · `json` (`json`, `jsonc`) · `markdown` (`md`, `markdown`, `mdx`) · `bash` (`bash`, `sh`, `shell`, `zsh`) · `yaml` (`yaml`, `yml`) · `plaintext` (`text`, `txt`)

Unknown languages silently degrade to plaintext — it can never break your page.

```typescript
import { listLanguages } from 'mikrolit';
listLanguages(); // ['bash', 'css', 'html', 'javascript', ...]
```

### Themes

`moln-dark` (default) · `moln-light` · `nord`

`moln-dark` and `moln-light` are the MikroSuite Builder palette — built from the same tokens molnos-console ships (code pane background, primary/muted text, the console's GitHub Primer syntax colors), so dropping them into the console is seamless. Pair them with the dual-theme stylesheet for a zero-re-render theme switch: `generateCSS('moln-light', { dark: 'moln-dark' })`.

```typescript
highlight(code, { lang: 'css', theme: 'moln-light' });
```

Or pass a custom theme object — same shape as the built-ins:

```typescript
const brand = {
  name: 'brand',
  type: 'dark',
  foreground: '#e4e1da',
  background: '#16161c',
  colors: { keyword: '#ffb86c', string: '#a5d6a7', comment: '#5f5c6e' /* … */ },
  styles: { comment: 'italic' }
};
highlight(code, { lang: 'js', theme: brand });
```

### Rendering modes: inline vs. classes

**Inline** (default) — zero CSS needed, drop anywhere:

```typescript
highlight(code, { lang: 'ts', style: 'inline' });
```

**Class** — smallest markup; you own the stylesheet, can theme with CSS variables and scope it per-app:

```typescript
import { generateCSS, highlight } from 'mikrolit';

const html = highlight(code, { lang: 'ts', style: 'class', classPrefix: 'mh' });
const css = generateCSS('moln-dark', { prefix: 'mh' });
// inject: <style>html{css}</style> or into your app's stylesheet
```

`generateCSS` only emits the theme's token/gutter/line rules — no opinionated container styles.
Set `padding`, `border-radius` etc. yourself:

```css
pre.mikrolit { padding: 1em; border-radius: 8px; }
```

Note the deliberate asymmetry: `generateCSS()` throws for unknown theme names (a developer error),
while `highlight()` silently falls back to the default theme (a rendered page must never crash).

This is the mode for console/admin apps that render a lot of code: token classes are stable
(`mh-keyword`, `mh-string`, `mh-comment`, …), and one stylesheet serves every highlighted block.

### Dual themes (light + dark in one stylesheet)

```typescript
const css = generateCSS('moln-light', { dark: 'moln-dark' });
```

This emits a single rule set that flips without re-rendering:

- `light-dark()` pairs with static light fallbacks in every rule (for app-forced schemes on any ancestor, e.g. `html[data-theme="dark"] { color-scheme: dark; }`),
- a `@media (prefers-color-scheme: dark)` block with static dark values (for OS-level switching on every engine, even ones without `light-dark()` support).

Switch your app's theme by toggling `color-scheme` on `<html>` or any ancestor — no JS re-render, no flash of the wrong theme, one small stylesheet. The built-in house pair is `generateCSS('moln-light', { dark: 'moln-dark' })`.

### Line numbers and highlighted lines

```typescript
highlight(code, {
  lang: 'js',
  lineNumbers: true,
  startLine: 10,           // first gutter number, e.g. for an excerpt
  highlightLines: '10, 12-13' // array or range string — numbers match the gutter
});
```

### Tokenizing for custom renderers

`tokenizeCode` gives you the raw token stream — bring your own rendering (frameworks, clipboard, diff views):

```typescript
import { tokenizeCode } from 'mikrolit';

for (const token of tokenizeCode('const x = 1', 'js')) {
  // { type: 'keyword' | 'string' | ... | '', content: string }
}
```

### Embedded languages

Included, no configuration: `<script>` and `<style>` blocks in HTML, and fenced code blocks in Markdown are tokenized with their own language (`\`\`\`ts`, `\`\`\`css`, …). Unknown fence languages fall back to plaintext.

### Custom languages

A language is a list of named states of ordered rules. Rules are sticky regexes with an optional `token`, state transitions (`push`/`pop`/`next`), guards (`when`), scratch data (`Frame.data`) and `embed`:

```typescript
import { registerLanguage } from 'mikrolit';

registerLanguage({
  name: 'graphql',
  aliases: ['gql'],
  states: {
    root: [
      { regex: /\s+/, token: '' },
      { regex: /#[^\n]*/, token: 'comment' },
      { regex: /"(?:[^"\\\n]|\\.)*"/, token: 'string' },
      { regex: /\b(?:query|mutation|fragment|on)\b/, token: 'keyword' },
      { regex: /\b[A-Za-z_][\w]*\b/, token: '' }
    ]
  }
});

highlight(source, { lang: 'graphql' });
```

### Framework integration (SvelteKit / vanilla / wherever)

```typescript
// e.g. a console UI — replacing a hand-rolled tok-* highlighter
import { highlight } from 'mikrolit';

element.innerHTML = highlight(source, { lang: 'js', style: 'class' });
// Pair with generateCSS('moln-dark') injected once, or keep style: 'inline' for a zero-CSS drop-in.
```

Remember that output is already entity-escaped; injecting it as `innerHTML` is safe. Do not re-escape it.

## API

| Export | Description |
| --- | --- |
| `highlight(code, options?)` | Highlight a string to `<pre><code>…</code></pre>` HTML |
| `tokenizeCode(code, lang?)` | Raw `Token[]` for custom renderers |
| `generateCSS(theme?, options?)` | Stylesheet for `class`-mode output |
| `registerLanguage(def)` / `registerTheme(theme)` | Extend the built-ins |
| `getLanguage(name)` / `getTheme(name)` | Look up registered definitions |
| `listLanguages()` / `listThemes()` | Canonical names of everything registered |
| `TOKEN_TYPES` | All token scope names (for theme authors) |

**Options** (`HighlightOptions`): `lang` · `theme` (name or object, default `moln-dark`) · `style` (`inline` | `class`, default `inline`) · `lineNumbers` · `startLine` · `highlightLines` (array or `'2-4, 9'`; numbers matching the gutter, so with `startLine: 10` the first line is `10`) · `classPrefix` (default `mh`) · `tabSize` (default `2`, clamped to 1–16).

## Performance

Measured with `npm run size` (esbuild, minified):

| Bundle | Size (gzip) |
| --- | --- |
| Everything (9 languages + 3 themes) | **≈ 6 kB** (19.2 kB raw) |
| Core engine only | ≈ 1.1 kB |

Highlighting a 5 kB source file takes ≈ 0.3 ms single-threaded (≈ 7 ms for 60 kB) — the tokenizer is a direct sticky-regex state machine with no backtracking grammars.

## Design notes

- **Why not TextMate/WASM?** Those are excellent and huge. mikrolit covers the languages web console/builder tooling actually shows (JS/TS/HTML/CSS/JSON/MD/Bash/YAML) with a hand-tuned tokenizer, and the difference in output quality is negligible for that corpus.
- **Safety over cleverness.** Anything the rules don't match is emitted as raw text (escaped). The highlighter can under-style, never corrupt. Every token stream is content-preserving (`tokens.join('') === input`), enforced by property-style tests across all languages × a nasty-input corpus.
- **Runs on the mikro runtime**, byte-identical to node (see `npm run test:mikro`). No lookbehind, no named groups, no `d`-flag dependency — the engine degrades gracefully on smaller regex profiles.
- **`sideEffects: false`**, dual ESM/CJS builds, per-entry subpath exports (`mikrolit/languages/*`, `mikrolit/themes/*`) for minimal bundles.
- Output intentionally avoids inline `<style>` tags and runtime CSS APIs; class mode is just classes.

## Development

```bash
npm install
npm run test       # licenses + types + biome + vitest (coverage)
npm run build      # tsup → lib/ (ESM + CJS + .d.ts)
npm run size       # report raw/gzip/brotli bundled sizes
```

`examples/demo.html` is a zero-build showcase — `npm run build && npx serve .` then open `/examples/demo.html`.

## Mikro compatibility

Beyond the node test suite, mikrolit is also bundled and run under **both node and the [mikro](https://github.com/mikaelvesavuori/mikro) runtime**, and the output of the two must match byte for byte, with node as the reference. Any difference fails the gate:

```bash
npm run test:mikro
```

It covers every built-in language and theme, the embedded-language machinery (`<script>`, Markdown fences) and the CSS stylesheet generator. The engine is deliberately built for mikro's smaller regex profile: no lookbehind, no named groups, no required `d` flag — capture-group offsets fall back to a sequential scan on engines without it. Mikro is a private sibling repository, so set `MIKRO_BIN` (e.g. `MIKRO_BIN=../mikro/build/mikro`); CI runs this job too (or skips it with a warning if `MIKRO_TOKEN` is not configured).

## License

MIT. See the `LICENSE` file.
