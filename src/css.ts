import { resolveTheme } from './registry.js';
import { sanitizeClassName, sanitizePrefix } from './sanitize.js';
import { type CSSOptions, type Theme, TOKEN_TYPES, type TokenType } from './types.js';

const resolve = (theme?: string | Theme): Theme => resolveTheme(theme);

/** font-style/font-weight declarations for one theme's type (italic/bold). */
const styleDeclarations = (theme: Theme, type: TokenType): string[] => {
  const declarations: string[] = [];
  const style = theme.styles?.[type];
  if (style?.includes('italic')) declarations.push('font-style: italic');
  if (style?.includes('bold')) declarations.push('font-weight: bold');
  return declarations;
};

/** color declaration for one theme's type, or nothing. */
const colorDeclaration = (theme: Theme, type: TokenType): string | null => {
  const color = theme.colors[type];
  return color ? `color: ${color}` : null;
};

interface RuleSet {
  container: string[];
  line: string[];
  token: Array<{ type: TokenType; declarations: string[] }>;
}

/** Build theme-specific parts of the stylesheet. Shared by single and dual output. */
const buildThemeRules = (theme: Theme, scope: string, prefix: string): RuleSet => {
  const token = TOKEN_TYPES.map((type) => ({
    type,
    declarations: [colorDeclaration(theme, type), ...styleDeclarations(theme, type)].filter(
      (d): d is string => d !== null
    )
  })).filter((rule) => rule.declarations.length > 0);

  return {
    container: [
      `${scope} { background: ${theme.background}; color: ${theme.foreground}; overflow: auto; }`
    ],
    line: [
      // Line spans carry their own trailing newline — block layout, no double spacing.
      `${scope} .${prefix}-line { display: block; }`,
      `${scope} .${prefix}-ln { display: inline-block; min-width: 2ch; text-align: right; user-select: none; -webkit-user-select: none; margin-right: 1.5em; opacity: .4; }`,
      `${scope} .${prefix}-line-highlight { background: rgba(128, 128, 128, .18); }`
    ],
    token
  };
};

const renderSingle = (scope: string, theme: Theme, prefix: string): string => {
  const rules = buildThemeRules(theme, scope, prefix);
  return [
    ...rules.container,
    ...rules.line,
    ...rules.token.map(
      (rule) => `${scope} .${prefix}-${rule.type} { ${rule.declarations.join('; ')}; }`
    )
  ].join('\n');
};

const dualToken = (light: Theme, dark: Theme, scope: string, prefix: string): string[] =>
  TOKEN_TYPES.map((type) => {
    const l = colorDeclaration(light, type)?.replace(/^color: /, '') ?? null;
    const d = colorDeclaration(dark, type)?.replace(/^color: /, '') ?? null;
    const declarations: string[] = [];
    if (l && d) declarations.push(`color: ${l}`, `color: light-dark(${l}, ${d})`);
    else if (l) declarations.push(`color: ${l}`);
    else if (d) declarations.push(`color: ${d}`);
    declarations.push(...styleDeclarations(light, type));
    if (declarations.length === 0) return null;
    return `${scope} .${prefix}-${type} { ${declarations.join('; ')}; }`;
  }).filter((line): line is string => line !== null);

/** Map of present font-style/font-weight per type — used to reconcile differs in dual mode. */
const styleMap = (theme: Theme, type: TokenType): Record<string, string> => {
  const map: Record<string, string> = {};
  for (const declaration of styleDeclarations(theme, type)) {
    const [property, value] = declaration.split(': ');
    if (property && value) map[property] = value;
  }
  return map;
};

const darkToken = (light: Theme, dark: Theme, scope: string, prefix: string): string[] => {
  const darkTokens = buildThemeRules(dark, scope, prefix).token;
  return TOKEN_TYPES.map((type) => {
    const declarations = [...(darkTokens.find((rule) => rule.type === type)?.declarations ?? [])];
    const lightStyles = styleMap(light, type);
    const darkStyles = styleMap(dark, type);
    for (const property of new Set([...Object.keys(lightStyles), ...Object.keys(darkStyles)])) {
      if (lightStyles[property] !== darkStyles[property]) {
        declarations.push(`${property}: ${darkStyles[property] ?? 'normal'}`);
      }
    }
    if (declarations.length === 0) return null;
    return `${scope} .${prefix}-${type} { ${declarations.join('; ')}; }`;
  }).filter((line): line is string => line !== null);
};

const renderDual = (light: Theme, dark: Theme, prefix: string): string => {
  const scope = '.mikrolit';
  const lineRules = buildThemeRules(light, scope, prefix).line;

  const container = `${scope} { background: ${light.background}; background: light-dark(${light.background}, ${dark.background}); color: ${light.foreground}; color: light-dark(${light.foreground}, ${dark.foreground}); overflow: auto; }`;
  const darkContainer = `${scope} { background: ${dark.background}; color: ${dark.foreground}; }`;

  // The media query covers OS-level preference on every engine, including older browsers
  // without light-dark(). The light-dark() pairs cover app-forced `color-scheme` on an ancestor.
  return [
    container,
    ...lineRules,
    ...dualToken(light, dark, scope, prefix),
    '@media (prefers-color-scheme: dark) {',
    darkContainer,
    ...darkToken(light, dark, scope, prefix),
    '}'
  ].join('\n');
};

/**
 * Generate a stylesheet for `class`-mode output.
 * @description Produces the pre/code container colors, one rule per token type present in the
 * theme, gutter styles for line numbers, and highlight-line backgrounds. Scope it yourself
 * (e.g. `.builder-root`) by targeting descendants — the classes are single, stable names.
 *
 * Pass a second theme as `{ dark: 'moln-dark' }` to emit a dual rule set. Every color is a
 * `light-dark()` pair with a static light fallback, plus a `@media (prefers-color-scheme: dark)`
 * block with static dark values — so the flip works with OS-level preference on any engine, and
 * with an app-forced scheme on any ancestor (`html[data-theme="dark"] { color-scheme: dark; }`).
 * No JS re-render, no flash of the wrong theme.
 *
 * @example
 * const css = generateCSS('moln-dark');
 * const dualCss = generateCSS('moln-light', { dark: 'moln-dark' });
 * document.head.insertAdjacentHTML('beforeend', `<style>${dualCss}</style>`);
 */
export const generateCSS = (theme?: string | Theme, options?: CSSOptions): string => {
  const resolved = resolve(theme);
  const prefix = sanitizePrefix(options?.prefix ?? 'mh');
  if (options?.dark) {
    const dark = resolve(options.dark);
    return renderDual(resolved, dark, prefix);
  }
  const themeClass = sanitizeClassName(resolved.name);
  return renderSingle(`.mikrolit.${prefix}-${themeClass}`, resolved, prefix);
};
