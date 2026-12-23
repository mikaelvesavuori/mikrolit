import { describe, expect, it } from 'vitest';
import { generateCSS, highlight, highlight as hl } from '../../src/index.js';
import { parseLineSpec, renderTokens, splitIntoLines } from '../../src/render.js';

describe('parseLineSpec', () => {
  it('parses reversed ranges and ignores junk', () => {
    expect([...parseLineSpec('4-2', 5)].sort()).toEqual([2, 3, 4]);
    expect([...parseLineSpec('abc, 1, -3', 5)]).toEqual([1]);
    expect([...parseLineSpec(undefined, 5)]).toEqual([]);
    expect([...parseLineSpec(42 as never, 5)]).toEqual([]);
  });

  it('clamps out-of-range line numbers', () => {
    expect([...parseLineSpec('1, 99', 3)]).toEqual([1]);
  });

  it('uses display numbers when startLine is set', () => {
    expect([...parseLineSpec('10, 12', 3, 10)]).toEqual([10, 12]);
    expect([...parseLineSpec('1, 9, 11', 3, 10)]).toEqual([11]); // 1-9 not visible with startLine 10
  });
});

describe('render internals', () => {
  it('drops newline-only tokens from split lines', () => {
    expect(splitIntoLines([{ type: '', content: '\n\n' }])).toHaveLength(3);
  });

  it('sanitizes a hostile classPrefix to a safe value', () => {
    const theme = {
      name: 'moln-dark',
      type: 'dark' as const,
      foreground: '#fff',
      background: '#000',
      colors: {}
    };
    const html = renderTokens([{ type: 'keyword', content: 'x' }], {
      theme,
      style: 'class',
      prefix: '!!!',
      lineNumbers: false,
      startLine: 1,
      highlightLines: new Set(),
      tabSize: 2
    });
    expect(html).toContain('class="mh-keyword"');
  });

  it('generateCSS falls back to moln-dark when called with nothing', () => {
    expect(generateCSS()).toContain('.mikrolit.mh-moln-dark');
  });
});

describe('robustness', () => {
  it('undefined-ish input never throws', () => {
    expect(hl(undefined as never, { lang: 'js' })).toContain('<pre');
    expect(hl(null as never, { lang: 'js' })).toContain('<pre');
  });

  it('classPrefix with special characters is sanitized everywhere', () => {
    const html = highlight('const x', { lang: 'js', style: 'class', classPrefix: 'a b"><x' });
    expect(html).toContain('abx-moln-dark');
  });
});
