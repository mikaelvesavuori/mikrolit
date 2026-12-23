import type { LanguageDefinition } from '../types.js';

const BASH_KEYWORDS = [
  'if',
  'then',
  'elif',
  'else',
  'fi',
  'for',
  'while',
  'until',
  'do',
  'done',
  'case',
  'esac',
  'in',
  'function',
  'select',
  'time',
  'echo',
  'printf',
  'local',
  'declare',
  'export',
  'unset',
  'shift',
  'return',
  'exit',
  'source',
  'alias',
  'set',
  'eval',
  'exec',
  'trap',
  'wait',
  'read',
  'break',
  'continue'
];

/** Bash/shell with variables, strings, flags and keywords. */
export const bash: LanguageDefinition = {
  name: 'bash',
  aliases: ['bash', 'sh', 'shell', 'zsh'],
  states: {
    root: [
      { regex: /\s+/, token: '' },
      { regex: /#[^\n]*/, token: 'comment' },
      { regex: /"/, token: 'string', push: 'doubleQuoted' },
      { regex: /'[^'\n]*'/, token: 'string' },
      { regex: /`(?:[^`\\]|\\[\s\S])*`/, token: 'string' },
      { regex: /\$\{[^}\n]*\}/, token: 'variable' },
      { regex: /\$[A-Za-z_][\w]*/, token: 'variable' },
      { regex: /\$[0-9@*?#$!-]/, token: 'variable' },
      { regex: /\$\(/, token: 'punctuation' },
      {
        regex: new RegExp(`\\b(?:${BASH_KEYWORDS.join('|')})\\b`),
        token: 'keyword'
      },
      { regex: /--?[A-Za-z][\w-]*/, token: 'property' }, // flags
      { regex: /\b\d[\d._]*\b/, token: 'number' },
      { regex: /&&|\|\||[|;&]/, token: 'operator' },
      { regex: /\(|\)|\{|\}|\[|\]/, token: 'punctuation' },
      { regex: /\b[A-Za-z_./][\w./-]*\b/, token: '' }
    ],
    doubleQuoted: [
      { regex: /\\[\s\S]/, token: 'escape' },
      { regex: /\$\{[^}\n]*\}/, token: 'variable' },
      { regex: /\$[A-Za-z_][\w]*/, token: 'variable' },
      { regex: /\$[0-9@*?#$!-]/, token: 'variable' },
      { regex: /\$\(/, token: 'punctuation' },
      { regex: /"/, token: 'string', pop: true },
      { regex: /[^$\\"]+/, token: 'string' },
      { regex: /[$\\]/, token: 'string' }
    ]
  }
};

export default bash;
