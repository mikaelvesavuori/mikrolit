import { describe, expect, it } from 'vitest';
import { tokenizeCode } from '../../src/index.js';

const types = (code: string, lang = 'javascript') => tokenizeCode(code, lang).map((t) => t.type);

describe('engine', () => {
  it('returns an empty stream for empty input', () => {
    expect(tokenizeCode('', 'javascript')).toEqual([]);
  });

  it('never gets stuck on unmatched input', () => {
    const tokens = tokenizeCode('😂\u0000~`~', 'javascript');
    expect(tokens.map((t) => t.content).join('')).toBe('😂\u0000~`~');
  });

  it('unterminated block comment consumes to end of input', () => {
    const tokens = tokenizeCode('const x = 1; /* never closed', 'javascript');
    expect(tokens.some((t) => t.type === 'comment' && t.content.includes('never closed'))).toBe(
      true
    );
  });

  it('unterminated string consumes to end of line', () => {
    const tokens = tokenizeCode('const s = "oops', 'javascript');
    expect(tokens.some((t) => t.type === 'string' && t.content === '"oops')).toBe(true);
  });

  it('distinguishes regex literals from division', () => {
    expect(types('const re = /ab+c/g;')).toContain('regexp');
    expect(types('const n = 1 / 2 / 3;')).not.toContain('regexp');
    expect(types('const x = a / b;')).not.toContain('regexp');
  });

  it('regex literal after keyword is a regex', () => {
    expect(types('return /ok/;')).toContain('regexp');
  });

  it('merges adjacent same-type tokens', () => {
    const tokens = tokenizeCode('aaaa bbbb', 'javascript');
    expect(tokens).toEqual([{ type: '', content: 'aaaa bbbb' }]);
  });

  it('splits template literal expressions and resumes string', () => {
    const tokens = tokenizeCode('`a${b}c`', 'javascript');
    expect(tokens.map((t) => [t.type, t.content])).toEqual([
      ['string', '`a'],
      ['punctuation', '${'],
      ['', 'b'],
      ['punctuation', '}'],
      ['string', 'c`']
    ]);
  });

  it('handles nested template literals', () => {
    const tokens = tokenizeCode('`x${`y${z}`}w`', 'javascript');
    expect(tokens.map((t) => t.content).join('')).toBe('`x${`y${z}`}w`');
    expect(tokens.filter((t) => t.type === 'punctuation' && t.content === '${')).toHaveLength(2);
  });

  it('javascript and typescript tokenize interfaces without crashing', () => {
    const tokens = tokenizeCode('interface Foo { bar: readonly string }', 'typescript');
    expect(tokens.map((t) => t.content).join('')).toBe('interface Foo { bar: readonly string }');
    expect(tokens.some((t) => t.type === 'keyword' && t.content === 'interface')).toBe(true);
    expect(tokens.some((t) => t.type === 'keyword' && t.content === 'readonly')).toBe(true);
  });

  it('capitalized identifiers become types', () => {
    expect(types('const x: Foo = bar', 'typescript')).toContain('type');
  });
});
