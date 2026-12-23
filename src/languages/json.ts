import type { LanguageDefinition } from '../types.js';

/** Lenient JSON (comments allowed, JSONC-style) with string keys colored as properties. */
export const json: LanguageDefinition = {
  name: 'json',
  aliases: ['json', 'jsonc'],
  states: {
    root: [
      { regex: /\s+/, token: '' },
      { regex: /\/\*[\s\S]*?\*\//, token: 'comment' },
      { regex: /\/\/[^\n]*/, token: 'comment' },
      { regex: /"(?:[^"\\\n]|\\.)*"(?=\s*:)/, token: 'property' },
      { regex: /"(?:[^"\\\n]|\\.)*"/, token: 'string' },
      { regex: /-?\b\d[\d.]*(?:[eE][+-]?\d+)?\b/, token: 'number' },
      { regex: /\b(?:true|false|null)\b/, token: 'literal' },
      { regex: /[{}[\],:]/, token: 'punctuation' }
    ]
  }
};

export default json;
