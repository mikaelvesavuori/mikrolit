import { tokenize } from './engine.js';
import { getLanguage, resolveTheme } from './registry.js';
import { parseLineSpec, renderToHTML } from './render.js';
import type { HighlightOptions, Theme, Token } from './types.js';

const DEFAULT_LANG = 'plaintext';

const resolveLanguage = (lang: string | undefined) => {
  const language = getLanguage(lang ?? DEFAULT_LANG) ?? getLanguage(DEFAULT_LANG);
  if (!language) {
    throw new Error('mikrolit: the plaintext fallback language is not registered');
  }
  return language;
};

const clampTabSize = (value: number | undefined): number =>
  Number.isFinite(value) ? Math.min(16, Math.max(1, Math.floor(value ?? 2))) : 2;

const clampStartLine = (value: number | undefined): number =>
  Number.isFinite(value) ? Math.max(1, Math.floor(value ?? 1)) : 1;

const baseConfig = (options: HighlightOptions | undefined, theme: Theme, lineCount: number) => {
  const startLine = clampStartLine(options?.startLine);
  return {
    theme,
    style: options?.style ?? ('inline' as const),
    prefix: options?.classPrefix ?? 'mh',
    lineNumbers: options?.lineNumbers ?? false,
    startLine,
    highlightLines: parseLineSpec(options?.highlightLines, lineCount, startLine),
    tabSize: clampTabSize(options?.tabSize)
  };
};

/**
 * Tokenize source code into a stream of {@link Token}s.
 * @description Useful for custom renderers (framework components, clipboard, diff views).
 * Unknown languages degrade to plaintext.
 */
export const tokenizeCode = (code: string, lang?: string): Token[] => {
  const source = String(code ?? '');
  const language = resolveLanguage(lang);
  return tokenize(source, language, (name) => getLanguage(name));
};

/**
 * Highlight source code into a `<pre><code>…</code></pre>` HTML string.
 * @description Output is fully escaped; unmatched input stays plain text.
 * Unknown theme names fall back to the default theme — highlighting must never break a rendered page.
 *
 * @example
 * highlight('const answer = 42', { lang: 'js' })
 * highlight('.a { color: red }', { lang: 'css', theme: 'moln-light', style: 'class' })
 */
export const highlight = (code: string, options?: HighlightOptions): string => {
  const source = String(code ?? '');
  const theme = resolveTheme(options?.theme, false);
  const language = resolveLanguage(options?.lang);
  const config = baseConfig(options, theme, source.split('\n').length);
  const tokens = tokenize(source, language, (name) => getLanguage(name));
  return renderToHTML(tokens, config);
};
