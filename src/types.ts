/**
 * Shared types for mikrolit.
 * @description Token types are flat, themeable scopes — deliberately close to what Shiki/TextMate
 * look like from the outside, but without any grammar/WASM baggage.
 */

export type TokenType =
  | 'text'
  | 'comment'
  | 'string'
  | 'escape'
  | 'regexp'
  | 'number'
  | 'keyword'
  | 'literal'
  | 'type'
  | 'function'
  | 'variable'
  | 'property'
  | 'tag'
  | 'attribute'
  | 'selector'
  | 'at-rule'
  | 'operator'
  | 'punctuation'
  | 'entity'
  | 'heading'
  | 'strong'
  | 'emphasis'
  | 'link'
  | 'code'
  | 'list'
  | 'important';

export const TOKEN_TYPES: TokenType[] = [
  'text',
  'comment',
  'string',
  'escape',
  'regexp',
  'number',
  'keyword',
  'literal',
  'type',
  'function',
  'variable',
  'property',
  'tag',
  'attribute',
  'selector',
  'at-rule',
  'operator',
  'punctuation',
  'entity',
  'heading',
  'strong',
  'emphasis',
  'link',
  'code',
  'list',
  'important'
];

export interface Token {
  /** Token scope — one of TOKEN_TYPES, or '' for unstyled text. */
  type: TokenType | '';
  /** Raw text content, exactly as it appears in the source. */
  content: string;
}

export interface EmbedSpec {
  /** Name (or alias) of the language to switch to. Unknown languages degrade to plaintext. */
  lang: string;
  /** Sticky regex matched at the current position to end the embedded region. */
  end: RegExp;
}

export interface Frame {
  /** Canonical name of the language this frame belongs to. */
  lang: string;
  /** Name of the current state within the language definition. */
  state: string;
  /** Scratch space for rules to share context (e.g. the current HTML tag name). */
  data: Record<string, unknown>;
  /** Sticky terminator for embedded frames — checked before any rule runs. */
  end?: RegExp;
}

export interface LanguageRule {
  /** Regular expression to match at the current position. Compiled sticky (`y`) internally. */
  regex: RegExp;
  /**
   * Token produced for the match. Use a single TokenType to style the whole match,
   * an array of TokenTypes to style capture groups 1..n, or '' for unstyled text.
   */
  token?: TokenType | Array<TokenType | ''> | '';
  /** Push a new state onto the frame stack (state machine transition). Function form is evaluated with the current frame's data. */
  push?: string | ((frame: Frame) => string | undefined);
  /** Pop the current state frame. Never pops the outermost frame. */
  pop?: boolean;
  /** Replace the current state with another one. */
  next?: string;
  /** Escape-hatch predicate: rule only applies when this returns true. */
  when?: (previous: Token | null) => boolean;
  /** Called after a match; lets rules stash context for later rules on the same frame. */
  onMatch?: (match: RegExpMatchArray, frame: Frame) => void;
  /** Switch to another language until `end` matches. Evaluated with the current frame's data. */
  embed?: EmbedSpec | ((match: RegExpMatchArray, frame: Frame) => EmbedSpec | null);
}

export interface LanguageDefinition {
  /** Canonical lowercase name, e.g. `javascript`. */
  name: string;
  /** Alternative names, e.g. `['js', 'mjs']`. */
  aliases?: string[];
  /** State tables. The entry state defaults to `root`. */
  states: Record<string, LanguageRule[]>;
  /** Name of the entry state. Defaults to `root`. */
  rootState?: string;
}

export interface Theme {
  /** Unique lowercase name, e.g. `moln-dark`. */
  name: string;
  /** Whether this is a dark or light theme. */
  type: 'dark' | 'light';
  /** Default foreground color (used for unstyled text). */
  foreground: string;
  /** Background color for the code container. */
  background: string;
  /** Foreground color per token type. Missing types inherit `foreground`. */
  colors: Partial<Record<TokenType, string>>;
  /** Extra inline styles per token type, e.g. `{ comment: 'italic' }`. */
  styles?: Partial<Record<TokenType, 'italic' | 'bold' | 'italic bold'>>;
}

export type LineSpec = number[] | string;

export interface HighlightOptions {
  /** Language name or alias. Unknown languages degrade gracefully to plaintext. Defaults to `plaintext`. */
  lang?: string;
  /** Theme name or Theme object. Defaults to `moln-dark`. */
  theme?: string | Theme;
  /**
   * Rendering mode:
   * - `inline`: all colors as inline styles. Zero CSS needed, biggest output.
   * - `class`: semantic class names (`mh-keyword`, …) styled by {@link generateCSS}. Smallest output.
   * Defaults to `inline`.
   */
  style?: 'inline' | 'class';
  /** Render a gutter with line numbers. */
  lineNumbers?: boolean;
  /** First line number to display when `lineNumbers` is on. Defaults to 1. */
  startLine?: number;
  /** Lines to highlight (1-based). Accepts an array or a range string like `'2-4, 9'`. Numbers match the gutter — with `startLine: 10`, the first line is 10. */
  highlightLines?: LineSpec;
  /** Class prefix used in `class` mode. Defaults to `mh`. Must match generateCSS's prefix. */
  classPrefix?: string;
  /** Tab size hint emitted on the `<pre>` element. Defaults to 2. */
  tabSize?: number;
}

export interface CSSOptions {
  /** Class prefix. Defaults to `mh`. */
  prefix?: string;
  /**
   * Optional dark theme to pair with the first argument. When set, a dual rule set is emitted:
   * `light-dark()` pairs with static light fallbacks, plus a `@media (prefers-color-scheme: dark)`
   * block with static dark values — OS-level switching works on any engine, and any ancestor can
   * pin the scheme (e.g. `html[data-theme="dark"] { color-scheme: dark; }`).
   */
  dark?: string | Theme;
}
