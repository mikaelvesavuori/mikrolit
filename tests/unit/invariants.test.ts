import { describe, expect, it } from 'vitest';
import { highlight, tokenizeCode } from '../../src/index.js';

const LANGUAGES = [
  'javascript',
  'typescript',
  'html',
  'css',
  'json',
  'markdown',
  'bash',
  'yaml',
  'plaintext'
];

const NASTY_INPUTS = [
  '',
  '\n',
  '\n\n\n\n',
  'a',
  '😂🎉\u0000\u001f',
  'a & b < c > d',
  'crlf\r\ninput\r\nhere',
  'const x = "unterminated string',
  '/* unterminated comment',
  '<!-- unterminated html comment',
  '`unterminated template',
  '<div><div><div><div><script>const a = 1;</script></div></div></div></div>',
  '{{{{{{[[[[[<((({{{{{{{',
  'x'.repeat(20_000),
  'const re = /^(?:a+)+$/;',
  'key: value\nlist:\n  - item\n  - item2\n',
  'a: b\nc: d\n'.repeat(500),
  '$HOME/bin/tool --flag="value with spaces" && other | pipe',
  '{ "json": { "nested": { "deep": [1, 2, { "x": true }] } } }',
  '# heading\n\n```js\nconst x = 1;\n```\n\ntext with _underscores_ and **bold**',
  '<style>.a:hover { content: "}"; }</style><script>if (a < b) { c(); }</script>'
];

describe('universal invariants', () => {
  for (const lang of LANGUAGES) {
    describe(lang, () => {
      for (const input of NASTY_INPUTS) {
        it(`preserves content exactly (${JSON.stringify(input.slice(0, 40))}…)`, () => {
          const tokens = tokenizeCode(input, lang);
          expect(tokens.map((t) => t.content).join('')).toBe(input);
        });

        it(`highlights without throwing`, () => {
          expect(() => highlight(input, { lang })).not.toThrow();
        });
      }
    });
  }

  it('never emits an unescaped entity in HTML output', () => {
    const input = 'a & b < c > d && "e" \'f\' <script>';
    for (const lang of LANGUAGES) {
      const html = highlight(input, { lang });
      expect(html).not.toMatch(/&(?!amp;|lt;|gt;)/);
      expect(html).not.toContain('<script>');
    }
  });
});
