import type { LanguageDefinition, LanguageRule } from '../types.js';

const root: LanguageRule[] = [
  { regex: /\s+/, token: '' },
  { regex: /\/\*[\s\S]*?\*\//, token: 'comment' },
  { regex: /\/\*[\s\S]*/, token: 'comment' }, // unterminated comment runs to EOF
  { regex: /"(?:[^"\\\n]|\\.)*"/, token: 'string' },
  { regex: /'(?:[^'\\\n]|\\.)*'/, token: 'string' },
  // Grouping at-rules: prelude as one token, body is a nested ruleset.
  {
    regex: /@(?:media|supports|layer|container|scope|starting-style)[^{};]*/i,
    token: 'at-rule',
    onMatch: (_match, frame) => {
      frame.data.grouping = true;
    }
  },
  { regex: /@[\w-]+[^;{"']*/, token: 'at-rule' },
  // Selectors
  { regex: /#[-_a-zA-Z][\w-]*/, token: 'selector' }, // id
  { regex: /\.[-_a-zA-Z][\w-]*/, token: 'selector' }, // class
  { regex: /::?[a-zA-Z-]+/, token: 'selector' }, // pseudo-class / pseudo-element
  { regex: /\[[^\]\n]*\]/, token: 'selector' }, // attribute selector
  { regex: /\*|>|\+|~/, token: 'operator' }, // universal + combinators
  { regex: /%|,/, token: 'punctuation' },
  { regex: /\b\d[\d.]*%?/, token: 'number' },
  { regex: /\b[a-zA-Z][\w-]*/, token: 'selector' }, // element / tag names
  { regex: /-+/, token: 'operator' },
  {
    regex: /\{/,
    token: 'punctuation',
    push: (frame) => {
      if (frame.data.grouping) {
        frame.data.grouping = false;
        return 'root';
      }
      return 'declaration';
    }
  },
  { regex: /\}/, token: 'punctuation', pop: true },
  { regex: /;/, token: 'punctuation' }
];

const declaration: LanguageRule[] = [
  { regex: /\s+/, token: '' },
  { regex: /\/\*[\s\S]*?\*\//, token: 'comment' },
  { regex: /\/\*[\s\S]*/, token: 'comment' }, // unterminated comment runs to EOF
  { regex: /!\s*important/i, token: 'important' },
  { regex: /"(?:[^"\\\n]|\\.)*"/, token: 'string' },
  { regex: /'(?:[^'\\\n]|\\.)*'/, token: 'string' },
  { regex: /#[0-9a-fA-F]{3,8}\b/, token: 'number' }, // hex color
  {
    regex:
      /\b\d[\d._]*(?:px|r?em|%|vh|vw|vmin|vmax|ch|ex|cm|mm|in|pt|pc|s|ms|hz|khz|deg|rad|turn|fr|lh|dpi|dpcm|dppx)?\b/i,
    token: 'number'
  },
  { regex: /\b[a-zA-Z-][\w-]*(?=\s*\()/, token: 'function' }, // functional notation: var(), rgb(), calc()
  { regex: /--[\w-]+(?=\s*:)/, token: 'property' }, // custom property
  { regex: /-?[a-zA-Z][\w-]*(?=\s*:)/, token: 'property' }, // property name
  { regex: /:|;|\(|\)|\[|\]/, token: 'punctuation' },
  { regex: /\{/, token: 'punctuation', push: 'declaration' },
  { regex: /\}/, token: 'punctuation', pop: true },
  { regex: /,/, token: 'punctuation' },
  { regex: /url\b/, token: 'at-rule' },
  { regex: /\b[a-zA-Z-][\w-]*\b/, token: '' }, // bare values: inherit, solid, bold…
  { regex: /\/(?!\*)|\*/, token: 'operator' }
];

/** CSS with ruleset and declaration states. Handles @media & co. by re-entering the ruleset state. */
export const css: LanguageDefinition = {
  name: 'css',
  aliases: ['css'],
  states: { root, declaration }
};

export default css;
