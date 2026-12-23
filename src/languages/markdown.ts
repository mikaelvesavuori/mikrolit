import type { LanguageDefinition, LanguageRule } from '../types.js';

const infoString = (raw: string): string => raw.slice(3).trim().toLowerCase();

const root: LanguageRule[] = [
  { regex: /\s+/, token: '' },
  // Fenced code blocks: the info string selects the embedded language.
  // A bare ``` line is treated as a fence marker (close) without re-embedding.
  {
    regex: /^```[\w-]+/m,
    token: 'code',
    embed: (m) => ({
      lang: infoString(m[0]) || 'plaintext',
      end: /^```[^\n]*$/m
    })
  },
  { regex: /^```[^\n]*/m, token: 'code' },
  { regex: /^#{1,6}[^\n]*/m, token: 'heading' },
  { regex: /^\s*(?:[-*+]|\d+\.)\s/m, token: 'list' },
  { regex: /^>[^\n]*/m, token: 'emphasis' },
  { regex: /^(?:-{3,}|\*{3,}|_{3,})[ \t]*$/m, token: 'operator' },
  { regex: /!?\[[^\]\n]*\]\([^)\n]*\)/, token: 'link' }, // link / image
  { regex: /`[^`\n]+`/, token: 'code' },
  { regex: /\*\*[^*\n]+\*\*/, token: 'strong' },
  { regex: /\b__[^_\n]+__\b/, token: 'strong' },
  { regex: /\*[^*\n]+\*/, token: 'emphasis' },
  { regex: /\b_[^_\n]+_\b/, token: 'emphasis' },
  { regex: /&[a-zA-Z#][\w#]*;?/, token: 'entity' },
  { regex: /[^\s`*![\]&_-]+/, token: '' },
  { regex: /[^\n]/, token: '' }
];

/** Markdown with fenced-code-block embedding. Unknown fence languages degrade to plaintext. */
export const markdown: LanguageDefinition = {
  name: 'markdown',
  aliases: ['md', 'markdown', 'mdx'],
  states: { root }
};

export default markdown;
