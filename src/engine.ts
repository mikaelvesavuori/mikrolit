import type {
  EmbedSpec,
  Frame,
  LanguageDefinition,
  LanguageRule,
  Token,
  TokenType
} from './types.js';

export type LanguageLookup = (name: string) => LanguageDefinition | undefined;

const STICKY_STRIP = /[gy]/g;

let dFlagSupported: boolean | undefined;

/** Compile a rule regex to sticky form, adding `d` when we need capture-group indices. */
const compile = (regex: RegExp, needIndices: boolean): RegExp => {
  const base = `${regex.flags.replace(STICKY_STRIP, '')}y`;
  if (needIndices && !regex.hasIndices && dFlagSupported !== false) {
    try {
      const withD = new RegExp(regex.source, `${base}d`);
      dFlagSupported = true;
      return withD;
    } catch {
      dFlagSupported = false; // engine without the `d` flag — group scan fallback kicks in
    }
  }
  return new RegExp(regex.source, base);
};

interface CompiledRule extends Omit<LanguageRule, 'regex'> {
  regex: RegExp;
}

interface CompiledLanguage extends Omit<LanguageDefinition, 'states'> {
  states: Record<string, CompiledRule[]>;
}

const compiledCache = new WeakMap<LanguageDefinition, CompiledLanguage>();

/** Pre-compile every rule of a language definition into sticky regexes. Cached per definition. */
export const compileLanguage = (def: LanguageDefinition): CompiledLanguage => {
  const cached = compiledCache.get(def);
  if (cached) return cached;
  const states: Record<string, CompiledRule[]> = {};
  for (const [name, rules] of Object.entries(def.states)) {
    states[name] = rules.map((rule) => ({
      ...rule,
      regex: compile(rule.regex, Array.isArray(rule.token))
    }));
  }
  const compiled: CompiledLanguage = { ...def, states };
  compiledCache.set(def, compiled);
  return compiled;
};

/**
 * Recover capture-group spans by scanning the match text left to right.
 * @description Used on engines without the `d` flag. Assumes non-overlapping groups
 * (sufficient for all built-in rules; nested/overlapping groups degrade to a single token).
 * Exported for tests.
 */
export const scanGroupSpans = (
  whole: string,
  match: RegExpMatchArray
): Array<[number, number] | undefined> | null => {
  const spans: Array<[number, number] | undefined> = [undefined];
  let cursor = 0;
  for (let gi = 1; gi < match.length; gi++) {
    const text = match[gi];
    if (text === undefined || text === '') {
      spans.push(undefined);
      continue;
    }
    const idx = whole.indexOf(text, cursor);
    if (idx === -1) return null;
    spans.push([idx, idx + text.length]);
    cursor = idx + text.length;
  }
  return spans;
};

const emitTokens = (rule: CompiledRule, match: RegExpMatchArray): Token[] => {
  const whole = match[0];
  const token = rule.token;

  if (token === undefined || token === '') return [{ type: '', content: whole }];

  if (typeof token === 'string') return [{ type: token, content: whole }];

  // Array token: capture group i maps to token[i - 1]; gaps fall back to punctuation.
  // Spans come from `match.indices` when supported, else from a sequential scan of the match.
  const spans = match.indices ?? scanGroupSpans(whole, match);
  if (!spans) return [{ type: token[0] ?? '', content: whole }];

  const base = match.indices ? (match.index ?? 0) : 0; // indices are absolute — normalize
  const out: Token[] = [];
  let cursor = 0;
  for (let gi = 1; gi < match.length; gi++) {
    const span = spans[gi];
    const text = match[gi];
    if (!span || text === undefined) continue;
    const start = span[0] - base;
    const end = span[1] - base;
    if (start > cursor) out.push({ type: 'punctuation', content: whole.slice(cursor, start) });
    out.push({ type: (token[gi - 1] ?? '') as TokenType | '', content: text });
    cursor = end;
  }
  if (cursor < whole.length) out.push({ type: 'punctuation', content: whole.slice(cursor) });
  return out.filter((t) => t.content.length > 0);
};

const mergeAdjacent = (tokens: Token[]): Token[] => {
  const merged: Token[] = [];
  for (const token of tokens) {
    if (token.content.length === 0) continue;
    const last = merged[merged.length - 1];
    if (last && last.type === token.type) last.content += token.content;
    else merged.push({ ...token });
  }
  return merged;
};

const MAX_FRAMES = 24;

/**
 * Tokenize source code against a language definition.
 * @description Tiny stateful engine: each language declares named states whose rules are tried
 * in order at the current position. Rules can push/pop states, switch embedded languages
 * (e.g. JavaScript inside `<script>`, a fenced code block inside Markdown) and carry data
 * between matches on the same frame. Unmatched input always advances one character,
 * so highlighting can never get stuck.
 */
export const tokenize = (
  code: string,
  language: LanguageDefinition,
  lookup: LanguageLookup
): Token[] => {
  const root = compileLanguage(language);
  const frames: (Frame & { def: CompiledLanguage })[] = [
    { lang: root.name, state: root.rootState ?? 'root', data: {}, def: root }
  ];

  const tokens: Token[] = [];
  let i = 0;
  let previous: Token | null = null;

  const pushToken = (token: Token) => {
    tokens.push(token);
    // Whitespace/unstyled-only matches don't move the "previous significant token" pointer.
    if (token.content.trim().length > 0) previous = token;
  };

  while (i < code.length) {
    const frame = frames[frames.length - 1];

    // 1) Embedded region terminator wins over any embedded rule.
    if (frame.end) {
      frame.end.lastIndex = i;
      if (frame.end.exec(code)) {
        frames.pop();
        continue;
      }
    }

    // 2) Try rules of the current state in order.
    const rules = frame.def.states[frame.state] ?? [];
    let matched = false;

    for (const rule of rules) {
      if (rule.when && !rule.when(previous)) continue;
      rule.regex.lastIndex = i;
      const match = rule.regex.exec(code);
      if (!match) continue;

      const text = match[0];
      if (text.length === 0) continue; // zero-width rule — let the fallback advance instead

      // Evaluate embedding before the frame is popped; it needs the frame's scratch data.
      let embedSpec: EmbedSpec | null = null;
      if (rule.embed) {
        embedSpec = typeof rule.embed === 'function' ? rule.embed(match, frame) : rule.embed;
      }

      for (const token of emitTokens(rule, match)) pushToken(token);

      let pushedFrame: (Frame & { def: CompiledLanguage }) | null = null;
      if (rule.push) {
        const nextState = typeof rule.push === 'function' ? rule.push(frame) : rule.push;
        if (nextState) {
          pushedFrame = {
            lang: frame.lang,
            state: nextState,
            data: {},
            def: frame.def
          };
          frames.push(pushedFrame);
        }
      } else if (rule.next) {
        frame.state = rule.next;
      }

      // onMatch targets the pushed frame when the rule pushes one, else the current frame.
      if (rule.onMatch) rule.onMatch(match, pushedFrame ?? frame);

      if (rule.pop && frames.length > 1) frames.pop();

      if (embedSpec && frames.length < MAX_FRAMES) {
        const embedded = lookup(embedSpec.lang) ?? lookup('plaintext');
        if (embedded) {
          const compiled = compileLanguage(embedded);
          frames.push({
            lang: compiled.name,
            state: compiled.rootState ?? 'root',
            data: {},
            def: compiled,
            end: compile(embedSpec.end, false)
          });
        }
      }

      i += text.length;
      matched = true;
      break;
    }

    // 3) Fallback: never get stuck, emit one raw character.
    if (!matched) {
      const char = code[i];
      pushToken({ type: '', content: char });
      i += 1;
    }
  }

  return mergeAdjacent(tokens);
};
