import type { LanguageDefinition } from '../types.js';

/** Plain text — no highlighting at all; the source passes through escaped and unspanned. */
export const plaintext: LanguageDefinition = {
  name: 'plaintext',
  aliases: ['text', 'txt', 'plain'],
  states: {
    root: [{ regex: /[\s\S]/, token: '' }]
  }
};

export default plaintext;
