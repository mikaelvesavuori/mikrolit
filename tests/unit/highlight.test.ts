import { describe, expect, it } from 'vitest';
import { highlight, tokenizeCode } from '../../src/index.js';

describe('highlight()', () => {
  it('produces a pre>code wrapper with inline theme styles by default', () => {
    const html = highlight('const x = 1', { lang: 'js' });
    expect(html).toMatch(/^<pre class="mikrolit"/);
    expect(html).toContain('<code>');
    expect(html).toContain('const</span>');
    expect(html).toContain('</code></pre>');
  });

  it('escapes HTML entities in source (XSS-safe)', () => {
    const html = highlight('<script>alert("x")</script> & co', { lang: 'plaintext' });
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&amp; co');
    expect(html).not.toContain('<script>alert');
  });

  it('falls back to plaintext for unknown languages', () => {
    const html = highlight('some <b>code</b>', { lang: 'cobol' });
    expect(html).toContain('some &lt;b&gt;code&lt;/b&gt;');
  });

  it('resolves language aliases', () => {
    for (const alias of ['js', 'mjs', 'cjs']) {
      expect(highlight('const x = 1', { lang: alias })).toContain('const</span>');
    }
    for (const alias of ['md']) {
      expect(highlight('# Hi', { lang: alias })).toContain('# Hi');
    }
  });

  it('defaults to moln-dark when the theme is unknown', () => {
    const html = highlight('x', { lang: 'js', theme: 'no-such-theme' });
    expect(html).toContain('background:#1a1a1a');
  });

  it('accepts a custom theme object', () => {
    const html = highlight('const', {
      lang: 'js',
      theme: {
        name: 'custom',
        type: 'dark',
        foreground: '#fff',
        background: '#000',
        colors: { keyword: '#ff0000' }
      }
    });
    expect(html).toContain('background:#000');
    expect(html).toContain('color:#ff0000');
  });

  it('renders line numbers with a gutter', () => {
    const html = highlight('a\nb\nc', { lang: 'plaintext', lineNumbers: true });
    expect(html).toContain('>1</span>a');
    expect(html).toContain('>2</span>b');
    expect(html).toContain('>3</span>c');
    expect(html).toContain('aria-hidden="true"');
  });

  it('respects startLine', () => {
    const html = highlight('a\nb', { lang: 'plaintext', lineNumbers: true, startLine: 41 });
    expect(html).toContain('>41</span>a');
    expect(html).toContain('>42</span>b');
  });

  it('highlights requested lines and parses range strings', () => {
    const html = highlight('a\nb\nc\nd', { lang: 'plaintext', highlightLines: '2, 4' });
    expect(html.match(/mh-line-highlight/g)?.length).toBe(2);
    const arrayHtml = highlight('a\nb\nc\nd', { lang: 'plaintext', highlightLines: [1, 3] });
    expect(arrayHtml.match(/mh-line-highlight/g)?.length).toBe(2);
  });

  it('highlightLines refers to gutter display numbers when startLine is set', () => {
    const html = highlight('a\nb\nc', {
      lang: 'plaintext',
      lineNumbers: true,
      startLine: 10,
      highlightLines: [10]
    });
    expect(html.match(/mh-line-highlight/g)?.length).toBe(1);
    expect(html).toContain('>10</span>');
    // Source-relative numbers don't exist in the gutter → no highlight
    expect(
      highlight('a\nb', { lang: 'plaintext', startLine: 10, highlightLines: [1] })
    ).not.toContain('mh-line-highlight');
  });

  it('renders line numbers and highlight classes in class mode too', () => {
    const html = highlight('one\ntwo\nthree', {
      lang: 'plaintext',
      style: 'class',
      lineNumbers: true,
      highlightLines: [2]
    });
    expect(html).toContain('class="mh-line mh-line-highlight"');
    expect(html).toContain('<span class="mh-ln" aria-hidden="true">2</span>two');
    expect(html).not.toContain('style="color:');
  });

  it('clamps NaN startLine to 1 and tabSize to 1-16', () => {
    const html = highlight('a\nb', { lang: 'plaintext', lineNumbers: true, startLine: NaN });
    expect(html).toContain('>1</span>a');
    expect(html).toContain('tab-size:2');
    expect(highlight('x', { lang: 'plaintext', tabSize: 999 })).toContain('tab-size:16');
    expect(highlight('x', { lang: 'plaintext', tabSize: -4 })).toContain('tab-size:1');
  });

  it('class mode emits class names instead of inline styles', () => {
    const html = highlight('const x = 1', { lang: 'js', style: 'class' });
    expect(html).toContain('class="mikrolit mh-moln-dark"');
    expect(html).toContain('<span class="mh-keyword">const</span>');
    expect(html).not.toContain('style="color:');
  });

  it('inline mode skips spans for unstyled tokens (smaller output)', () => {
    const html = highlight('plain words only', { lang: 'plaintext', theme: 'moln-dark' });
    expect(html).not.toContain('<span');
  });

  it('tokenize and highlight agree on content', () => {
    const code = 'const answer = 42 // deep';
    const tokens = tokenizeCode(code, 'js');
    expect(tokens.map((t) => t.content).join('')).toBe(code);
  });

  it('works with embedded HTML structure end to end', () => {
    const html = highlight('<p title="t">hi</p>', { lang: 'html' });
    expect(html).toContain('<span style="color:#7ee787">p</span>'); // tag
    expect(html).toContain('title</span>'); // attribute
  });
});
