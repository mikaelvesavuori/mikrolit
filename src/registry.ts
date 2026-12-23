import type { LanguageDefinition, Theme } from './types.js';

const languageRegistry = new Map<string, LanguageDefinition>();
const themeRegistry = new Map<string, Theme>();
const aliasRegistry = new Map<string, string>();

/** Register (or replace) a language. Its aliases are registered too. */
export const registerLanguage = (language: LanguageDefinition): void => {
  languageRegistry.set(language.name, language);
  for (const alias of language.aliases ?? []) aliasRegistry.set(alias, language.name);
};

/** Register (or replace) a theme. */
export const registerTheme = (theme: Theme): void => {
  themeRegistry.set(theme.name, theme);
};

export const getLanguage = (name: string): LanguageDefinition | undefined => {
  const key = name.toLowerCase().trim();
  const canonical = aliasRegistry.get(key) ?? key;
  return languageRegistry.get(canonical);
};

export const getTheme = (name: string): Theme | undefined =>
  themeRegistry.get(name.toLowerCase().trim());

export const listLanguages = (): string[] => [...languageRegistry.keys()].sort();

export const listThemes = (): string[] => [...themeRegistry.keys()].sort();

const DEFAULT_THEME = 'moln-dark';

/**
 * Resolve a theme option to a Theme object.
 * @description `strict: true` (default) throws for unknown theme names — used by generateCSS,
 * where a wrong name is a developer error. With `strict: false`, unknown names fall back
 * to the default theme — used by highlight(), which must never break a rendered page.
 */
export const resolveTheme = (theme: string | Theme | undefined, strict = true): Theme => {
  if (theme && typeof theme === 'object') return theme;
  const name = theme ?? DEFAULT_THEME;
  const resolved = getTheme(name);
  if (resolved) return resolved;
  if (strict) throw new Error(`mikrolit: theme "${name}" is not registered`);
  const fallback = getTheme(DEFAULT_THEME);
  if (!fallback) throw new Error('mikrolit: the default theme is not registered');
  return fallback;
};
