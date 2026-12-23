import { sanitizeClassName, sanitizePrefix } from './sanitize.js';
import type { LineSpec, Theme, Token, TokenType } from './types.js';

const escapeHtml = (value: string): string =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * Parse a line-number spec into a set of line numbers.
 * @description Numbers are absolute display numbers — with `startLine: 10`, the first
 * rendered line is 10, and `highlightLines` must refer to it.
 */
export const parseLineSpec = (
  spec: LineSpec | undefined,
  lineCount: number,
  startLine = 1
): Set<number> => {
  const lines = new Set<number>();
  if (!spec) return lines;
  const add = (n: number) => {
    if (Number.isFinite(n) && n >= startLine && n <= startLine + lineCount - 1) lines.add(n);
  };
  if (Array.isArray(spec)) {
    for (const n of spec) add(n);
    return lines;
  }
  if (typeof spec !== 'string') return lines;
  for (const part of spec.split(',')) {
    const chunk = part.trim();
    if (!chunk) continue;
    const range = chunk.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      const from = Number(range[1]);
      const to = Number(range[2]);
      for (let n = Math.min(from, to); n <= Math.max(from, to); n++) add(n);
    } else {
      add(Number(chunk));
    }
  }
  return lines;
};

/** Split a token stream into lines. Newlines live between lines; token content never contains one. */
export const splitIntoLines = (tokens: Token[]): Token[][] => {
  const lines: Token[][] = [[]];
  for (const token of tokens) {
    const parts = token.content.split('\n');
    for (let p = 0; p < parts.length; p++) {
      if (p > 0) lines.push([]);
      if (parts[p].length > 0)
        lines[lines.length - 1].push({ type: token.type, content: parts[p] });
    }
  }
  return lines;
};

export interface RenderConfig {
  theme: Theme;
  style: 'inline' | 'class';
  prefix: string;
  lineNumbers: boolean;
  startLine: number;
  highlightLines: Set<number>;
  tabSize: number;
}

const inlineTokenStyle = (type: TokenType, theme: Theme): string => {
  const declarations: string[] = [];
  const color = theme.colors[type];
  if (color) declarations.push(`color:${color}`);
  const style = theme.styles?.[type];
  if (style?.includes('italic')) declarations.push('font-style:italic');
  if (style?.includes('bold')) declarations.push('font-weight:bold');
  return declarations.join(';');
};

export const renderTokens = (tokens: Token[], config: RenderConfig): string => {
  const { theme, style, lineNumbers, startLine, highlightLines } = config;
  const prefix = sanitizePrefix(config.prefix);
  const lines = splitIntoLines(tokens);
  const digits = String(startLine + lines.length - 1).length;
  const wrapLines = lineNumbers || highlightLines.size > 0;

  const renderToken = (token: Token): string => {
    const content = escapeHtml(token.content);
    if (token.type === '') return content;
    if (style === 'class') return `<span class="${prefix}-${token.type}">${content}</span>`;
    const inlineStyle = inlineTokenStyle(token.type, theme);
    // Unstyled but explicitly-typed token (e.g. `operator` absent from theme) — no span.
    if (!inlineStyle) return content;
    return `<span style="${inlineStyle}">${content}</span>`;
  };

  const renderedLines = lines.map((line, index) => {
    const number = startLine + index;
    const body = line.map(renderToken).join('');
    if (!wrapLines) return body;

    const classes = [`${prefix}-line`];
    if (highlightLines.has(number)) classes.push(`${prefix}-line-highlight`);

    const gutter = lineNumbers
      ? style === 'class'
        ? `<span class="${prefix}-ln" aria-hidden="true"${digits > 2 ? ` style="min-width:${digits}ch"` : ''}>${number}</span>`
        : `<span style="display:inline-block;min-width:${digits}ch;text-align:right;user-select:none;-webkit-user-select:none;margin-right:1.5em;opacity:.4" aria-hidden="true">${number}</span>`
      : '';

    // Lines are block spans with the newline inside: tight spacing, full-width highlight
    // bars, and newlines survive copy-paste. display:block is inline for `inline` mode
    // (zero CSS required) and emitted by generateCSS for `class` mode.
    const declarations: string[] = [];
    if (style === 'inline') declarations.push('display:block');
    if (style !== 'class' && highlightLines.has(number))
      declarations.push('background:rgba(128,128,128,.18)');
    const inlineStyle = declarations.length > 0 ? ` style="${declarations.join(';')}"` : '';

    // The trailing newline lives inside the block span so block lines never double-space.
    return `<span class="${classes.join(' ')}"${inlineStyle}>${gutter}${body}\n</span>`;
  });

  return wrapLines ? renderedLines.join('') : renderedLines.join('\n');
};

/** Wrap rendered token HTML in a `<pre><code>` container with theme colors. */
export const renderToHTML = (tokens: Token[], config: RenderConfig): string => {
  const { theme, style, prefix, tabSize } = config;
  const inner = renderTokens(tokens, config);
  if (style === 'class') {
    const safePrefix = sanitizePrefix(prefix);
    const themeClass = sanitizeClassName(theme.name);
    return `<pre class="mikrolit ${safePrefix}-${themeClass}" tabindex="0" style="tab-size:${tabSize}"><code>${inner}</code></pre>`;
  }
  return `<pre class="mikrolit" tabindex="0" style="background:${theme.background};color:${theme.foreground};tab-size:${tabSize};overflow:auto"><code>${inner}</code></pre>`;
};
