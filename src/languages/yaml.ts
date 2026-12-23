import type { LanguageDefinition } from '../types.js';

const YAML_LITERALS = ['true', 'false', 'null', '~', 'yes', 'no', 'on', 'off'];

/** YAML with keys, anchors, directives and comments. Block scalars are rendered as plain text. */
export const yaml: LanguageDefinition = {
  name: 'yaml',
  aliases: ['yaml', 'yml'],
  states: {
    root: [
      { regex: /\s+/, token: '' },
      { regex: /#[^\n]*/, token: 'comment' },
      { regex: /^---[ \t]*$/m, token: 'keyword' },
      { regex: /^\.\.\.[ \t]*$/m, token: 'keyword' },
      { regex: /^%YAML[^\n]*/m, token: 'at-rule' },
      // Keys: `key:`, `"quoted key":`, `- key:`
      {
        regex: /^([ \t]*(?:-[ \t]+)?)("[^"\n]*"|'[^'\n]*'|[\w.-]+)(?=[ \t]*:)/m,
        token: ['', 'property']
      },
      { regex: /"(?:[^"\\]|\\.)*"/, token: 'string' },
      { regex: /'(?:[^']|'')*'/, token: 'string' },
      { regex: /[&*][\w-]+/, token: 'entity' }, // anchors & aliases
      { regex: /!!?[\w-]+/, token: 'at-rule' }, // explicit tags
      { regex: /<[^>\n]*>/, token: 'type' }, // !!python/object tags etc.
      { regex: /\b\d[\d._]*(?:[eE][+-]?\d+)?\b/, token: 'number' },
      { regex: new RegExp(`\\b(?:${YAML_LITERALS.join('|')})\\b`, 'i'), token: 'literal' },
      { regex: /\|[-+]?\d*|>[-+]?\d*/, token: 'at-rule' }, // block scalar indicators
      { regex: /:|[[\]{},-]/, token: 'punctuation' },
      { regex: /\b[\w][\w.\-/]*\b/, token: '' }
    ]
  }
};

export default yaml;
