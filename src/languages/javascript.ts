import type { LanguageDefinition, LanguageRule, Token } from '../types.js';

const JS_KEYWORDS = [
  'await',
  'async',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'debugger',
  'default',
  'delete',
  'do',
  'else',
  'export',
  'extends',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'import',
  'in',
  'instanceof',
  'let',
  'new',
  'of',
  'return',
  'static',
  'switch',
  'this',
  'throw',
  'try',
  'typeof',
  'var',
  'void',
  'while',
  'with',
  'yield'
];

const TS_KEYWORDS = [
  'abstract',
  'as',
  'asserts',
  'declare',
  'enum',
  'implements',
  'infer',
  'interface',
  'is',
  'keyof',
  'module',
  'namespace',
  'override',
  'private',
  'protected',
  'public',
  'readonly',
  'satisfies',
  'type'
];

const BUILTIN_TYPES = [
  'string',
  'number',
  'boolean',
  'symbol',
  'bigint',
  'object',
  'any',
  'unknown',
  'never'
];

const LITERALS = ['true', 'false', 'null', 'undefined', 'NaN', 'Infinity'];

const wordRE = (words: string[]) => new RegExp(`\\b(?:${words.join('|')})\\b`);

const numberRE =
  /\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\d[\d_]*(?:\.[\d_]+)?(?:[eE][+-]?\d[\d_]*)?n?)\b/;

/** True when a `/` here opens a regex literal rather than division. */
const regexAllowed = (prev: Token | null): boolean => {
  if (!prev) return true;
  if (prev.type === 'keyword' || prev.type === 'operator' || prev.type === 'comment') return true;
  if (prev.type === 'punctuation') return ![')', ']', '}'].includes(prev.content.trim());
  return false; // identifiers, numbers, strings, template output — it's division
};

const regexLiteral = /\/(?![/*])(?:\\[\s\S]|\[(?:\\[\s\S]|[^\]\\\n])*\]|[^\\/[\]\n])+\/[dgimsuvy]*/;

export interface JavaScriptOptions {
  name: string;
  aliases: string[];
  typescript?: boolean;
}

export const createJavaScriptLanguage = ({
  name,
  aliases,
  typescript = false
}: JavaScriptOptions): LanguageDefinition => {
  const keywords = typescript ? [...JS_KEYWORDS, ...TS_KEYWORDS] : JS_KEYWORDS;

  const rootRules: LanguageRule[] = [
    { regex: /\s+/, token: '' },
    { regex: /\/\/[^\n]*/, token: 'comment' },
    { regex: /\/\*[\s\S]*?\*\//, token: 'comment' },
    { regex: /\/\*[\s\S]*/, token: 'comment' }, // unterminated comment runs to EOF
    { regex: /`/, token: 'string', push: 'template' },
    { regex: regexLiteral, token: 'regexp', when: regexAllowed },
    { regex: /"(?:[^"\\\n]|\\.)*"/, token: 'string' },
    { regex: /"(?:[^"\\\n]|\\.)*/, token: 'string' },
    { regex: /'(?:[^'\\\n]|\\.)*'/, token: 'string' },
    { regex: /'(?:[^'\\\n]|\\.)*/, token: 'string' },
    { regex: numberRE, token: 'number' },
    { regex: wordRE(LITERALS), token: 'literal' },
    { regex: wordRE(BUILTIN_TYPES), token: 'type' },
    { regex: /\b[A-Z][\w$]*\b/, token: 'type' },
    { regex: wordRE(keywords), token: 'keyword' },
    { regex: /@[A-Za-z_$][\w$]*/, token: 'at-rule' }, // decorators
    { regex: /\b[A-Za-z_$][\w$]*(?=\s*\()/, token: 'function' }, // call sites
    { regex: /\b[A-Za-z_$][\w$]*(?=\s*:)/, token: 'property' }, // object keys
    { regex: /(\.)([A-Za-z_$][\w$]*)/, token: ['punctuation', 'property'] }, // member access
    { regex: /\b[A-Za-z_$][\w$]*\b/, token: '' },
    { regex: /=>/, token: 'operator' },
    { regex: /[+\-*/%=!&|^~<>?:]+/, token: 'operator' },
    { regex: /[{}()[\];,.]/, token: 'punctuation' }
  ];

  const templateExpression: LanguageRule[] = [
    { regex: /\}/, token: 'punctuation', pop: true },
    ...rootRules
  ];

  const template: LanguageRule[] = [
    { regex: /\\[\s\S]/, token: 'escape' },
    { regex: /\$\{/, token: 'punctuation', push: 'templateExpr' },
    { regex: /`/, token: 'string', pop: true },
    { regex: /[^`\\$]+/, token: 'string' },
    { regex: /\$(?!\{)/, token: 'string' },
    { regex: /\\/, token: 'string' }
  ];

  return {
    name,
    aliases,
    states: {
      root: rootRules,
      template,
      templateExpr: templateExpression
    }
  };
};

export const javascript: LanguageDefinition = createJavaScriptLanguage({
  name: 'javascript',
  aliases: ['js', 'mjs', 'cjs']
});

export default javascript;
