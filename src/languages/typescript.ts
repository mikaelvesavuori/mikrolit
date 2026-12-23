import type { LanguageDefinition } from '../types.js';
import { createJavaScriptLanguage, type JavaScriptOptions } from './javascript.js';

const options: JavaScriptOptions = {
  name: 'typescript',
  aliases: ['ts', 'mts', 'cts'],
  typescript: true
};

/** TypeScript = JavaScript rules + the TypeScript keyword set. */
export const typescript: LanguageDefinition = createJavaScriptLanguage(options);

export default typescript;
