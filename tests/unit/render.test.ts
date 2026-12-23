import { describe, expect, it } from 'vitest';
import { highlight } from '../../src/index.js';

describe('render pipeline', () => {
  it('splits multiline tokens across line-number gutters', () => {
    const code = 'const x = 1;\n/* multi\n   line */\nconst y = 2;';
    const html = highlight(code, { lang: 'javascript', lineNumbers: true });
    expect(html).toContain('>1</span>');
    expect(html).toContain('>2</span>');
    expect(html).toContain('>3</span>');
    expect(html).toContain('>4</span>');
    // The block comment content must appear in lines 2-3
    expect(html).toContain('/* multi');
    expect(html).toContain('line */');
  });

  it('never emits an unescaped ampersand or angle bracket', () => {
    const messy = 'a & b < c > d && e';
    const html = highlight(messy, { lang: 'plaintext' });
    expect(html).not.toMatch(/&(?!amp;|lt;|gt;)/);
    expect(html).not.toContain('> c');
  });

  it('preserves exact source through spans', () => {
    const code = 'line one\nline two\nline three';
    const html = highlight(code, { lang: 'plaintext' });
    expect(html).toContain('line one\nline two\nline three');
  });

  it('handles mixed newline styles as opaque text', () => {
    // Tokens never interpret \r — it passes through untouched
    const html = highlight('a\rb\nc', { lang: 'plaintext' });
    expect(html).toContain('a\rb\nc');
  });

  it('string containing comment markers stays a string', () => {
    const html = highlight('const u = "http://example.com/*not comment*/";', {
      lang: 'javascript'
    });
    expect(html).toContain('example.com/*not comment*/"</span>');
    expect(html).not.toContain('not comment</span>\n</code>');
  });

  it('highlightLines with lineNumbers coexist', () => {
    const html = highlight('one\ntwo\nthree', {
      lang: 'plaintext',
      lineNumbers: true,
      highlightLines: [2]
    });
    expect(html).toContain('mh-line-highlight');
    expect(html).toContain('>2</span>two');
  });

  it('every built-in theme renders without missing-color spans', () => {
    for (const theme of ['nord', 'moln-dark', 'moln-light']) {
      const html = highlight('const s = "x" // c\nlet n = 1', { lang: 'javascript', theme });
      expect(html.length).toBeGreaterThan(0);
      expect(html).not.toContain('undefined');
    }
  });
});
