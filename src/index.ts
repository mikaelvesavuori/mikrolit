import { generateCSS } from './css.js';
import { highlight, tokenizeCode } from './highlight.js';
import { builtinLanguages } from './languages/index.js';
import {
  getLanguage,
  getTheme,
  listLanguages,
  listThemes,
  registerLanguage,
  registerTheme
} from './registry.js';
import { builtinThemes } from './themes/index.js';

// Register built-ins at module load. Kept as explicit calls (not bare side effects)
// so bundlers can reason about the module graph.
for (const language of builtinLanguages) registerLanguage(language);
for (const theme of builtinThemes) registerTheme(theme);

export type {
  CSSOptions,
  HighlightOptions,
  LanguageDefinition,
  LanguageRule,
  LineSpec,
  Theme,
  Token,
  TokenType
} from './types.js';
export { TOKEN_TYPES } from './types.js';
export {
  generateCSS,
  getLanguage,
  getTheme,
  highlight,
  listLanguages,
  listThemes,
  registerLanguage,
  registerTheme,
  tokenizeCode
};
