import { describe, expect, it } from 'vitest';
import type { LanguageDefinition, Theme } from '../../src/index.js';
import {
  generateCSS,
  highlight,
  listLanguages,
  listThemes,
  registerLanguage,
  registerTheme
} from '../../src/index.js';

describe('generateCSS()', () => {
  it('emits container, gutter and token rules', () => {
    const css = generateCSS('moln-dark');
    expect(css).toContain('.mikrolit.mh-moln-dark { background: #1a1a1a');
    expect(css).toContain('.mh-keyword');
    expect(css).toContain('.mh-ln');
    expect(css).toContain('.mh-line-highlight');
  });

  it('includes font-style/weight from theme styles', () => {
    const css = generateCSS('moln-dark');
    expect(css).toMatch(/\.mh-comment \{[^}]*font-style: italic/);
  });

  it('honours a custom prefix', () => {
    const css = generateCSS('moln-light', { prefix: 'code' });
    expect(css).toContain('.code-keyword');
    expect(css).not.toContain('.mh-keyword');
  });

  it('throws for unknown theme names', () => {
    expect(() => generateCSS('bogus-theme')).toThrow('bogus-theme');
    expect(() => generateCSS('moln-light', { dark: 'bogus-theme' })).toThrow('bogus-theme');
  });

  it('dual mode emits light-dark() pairs with static light fallbacks', () => {
    const css = generateCSS('moln-light', { dark: 'moln-dark' });
    expect(css).toContain('background: #f5f5f5; background: light-dark(#f5f5f5, #1a1a1a)');
    expect(css).toContain('.mh-keyword { color: #cf222e; color: light-dark(#cf222e, #ff7b72); }');
    // no theme suffix in dual mode — the pair owns everything
    expect(css).not.toContain('.mh-github');
    expect(css).not.toContain('.mikrolit.mh-');
  });

  it('dual mode emits light theme font styles in the base rule', () => {
    const css = generateCSS('moln-light', { dark: 'moln-dark' });
    expect(css).toContain(
      '.mh-comment { color: #6b6b6b; color: light-dark(#6b6b6b, #8f8f8f); font-style: italic; }'
    );
    expect(css).toContain(
      '.mh-heading { color: #0550ae; color: light-dark(#0550ae, #79c0ff); font-weight: bold; }'
    );
  });

  it('dual mode emits a media-query block with static dark values', () => {
    const css = generateCSS('moln-light', { dark: 'moln-dark' });
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain('.mh-keyword { color: #ff7b72; }');
    expect(css).toContain('background: #1a1a1a');
  });

  it('dual mode resets light-only font styles in the dark block', () => {
    const boldLight = {
      name: 'bold-light',
      type: 'light' as const,
      foreground: '#111',
      background: '#fff',
      colors: { keyword: '#b000b0' },
      styles: { keyword: 'italic' as const }
    };
    const plainDark = {
      name: 'plain-dark',
      type: 'dark' as const,
      foreground: '#eee',
      background: '#000',
      colors: { keyword: '#ff70ff' }
    };
    const css = generateCSS(boldLight, { dark: plainDark });
    expect(css).toContain('font-style: italic');
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    // no italic in the dark theme — the dark block must reset it
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{[\s\S]*font-style: normal/);
  });

  it('dual mode with custom themes', () => {
    const css = generateCSS('moln-light', { dark: 'moln-dark' });
    expect(css).toContain('light-dark(#cf222e, #ff7b72)');
  });
});

describe('registries', () => {
  it('lists the built-in languages and themes', () => {
    expect(listLanguages()).toEqual(
      expect.arrayContaining([
        'javascript',
        'typescript',
        'css',
        'html',
        'json',
        'markdown',
        'bash',
        'yaml',
        'plaintext'
      ])
    );
    expect(listThemes()).toEqual(expect.arrayContaining(['nord', 'moln-dark', 'moln-light']));
  });

  it('registers and uses a custom language end to end', () => {
    const todo: LanguageDefinition = {
      name: 'todo-list',
      aliases: ['todo'],
      states: {
        root: [
          { regex: /\s+/, token: '' },
          { regex: /TODO|DONE/, token: 'keyword' },
          { regex: /[^\s]+/, token: '' }
        ]
      }
    };
    registerLanguage(todo);
    const html = highlight('TODO ship it', { lang: 'todo' });
    expect(html).toContain('TODO</span>');
  });

  it('registers and uses a custom theme end to end', () => {
    const custom: Theme = {
      name: 'bright',
      type: 'light',
      foreground: '#111',
      background: '#fff',
      colors: { keyword: '#b000b0' }
    };
    registerTheme(custom);
    expect(highlight('const', { lang: 'js', theme: 'bright' })).toContain('color:#b000b0');
    expect(generateCSS('bright')).toContain('.mh-keyword { color: #b000b0; }');
  });
});
