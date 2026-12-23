import { describe, expect, it } from 'vitest';
import { highlight, tokenizeCode } from '../../src/index.js';

const contents = (code: string, lang = 'css') =>
  tokenizeCode(code, lang).map((t) => [t.type, t.content] as const);

describe('css', () => {
  it('highlights selectors, properties and values', () => {
    const tokens = contents('.card { color: red; }');
    expect(tokens).toContainEqual(['selector', '.card']);
    expect(tokens).toContainEqual(['property', 'color']);
  });

  it('highlights hex colors and numbers with units', () => {
    expect(contents('a { width: 10px }')).toContainEqual(['number', '10px']);
    expect(contents('a { color: #a5d6ff }')).toContainEqual(['number', '#a5d6ff']);
  });

  it('highlights at-rules and nested rulesets (@media)', () => {
    const tokens = contents('@media (min-width: 960px) { .a { top: 0 } }');
    expect(tokens.some(([t, c]) => t === 'at-rule' && c.includes('@media'))).toBe(true);
    expect(tokens).toContainEqual(['selector', '.a']); // nested ruleset still highlighted
    expect(tokens).toContainEqual(['property', 'top']);
  });

  it('highlights !important', () => {
    expect(contents('a { color: red !important }')).toContainEqual(['important', '!important']);
  });

  it('handles comments', () => {
    expect(contents('a /* note */ b')).toContainEqual(['comment', '/* note */']);
  });
});

describe('html', () => {
  it('colors tag names, attributes and strings differently', () => {
    const tokens = contents('<div class="card">', 'html');
    expect(tokens).toContainEqual(['tag', 'div']);
    expect(tokens).toContainEqual(['attribute', 'class']);
    expect(tokens).toContainEqual(['string', '"card"']);
  });

  it('embeds JavaScript inside <script>', () => {
    const tokens = contents('<script>const answer = 42</script>', 'html');
    expect(tokens).toContainEqual(['keyword', 'const']);
    expect(tokens).toContainEqual(['number', '42']);
  });

  it('embeds CSS inside <style>', () => {
    const tokens = contents('<style>.a { color: red }</style>', 'html');
    expect(tokens).toContainEqual(['selector', '.a']);
    expect(tokens).toContainEqual(['property', 'color']);
  });

  it('does not embed after self-closing <script/>', () => {
    const tokens = contents('<script src="a.js" />const x = 1', 'html');
    expect(tokens.some(([t]) => t === 'keyword')).toBe(false);
  });

  it('escapes markup in output', () => {
    const html = highlight('<b>bold</b>', { lang: 'html' });
    expect(html).toContain('&lt;');
    expect(html).not.toContain('<b>bold</b>');
  });

  it('handles comments and doctype', () => {
    expect(contents('<!-- hi -->', 'html')).toContainEqual(['comment', '<!-- hi -->']);
    expect(contents('<!DOCTYPE html>', 'html')).toContainEqual(['keyword', '<!DOCTYPE html>']);
  });
});

describe('json', () => {
  it('colors keys as properties, strings, numbers and literals', () => {
    const tokens = contents('{ "a": "b", "n": 42, "ok": true }', 'json');
    expect(tokens).toContainEqual(['property', '"a"']);
    expect(tokens).toContainEqual(['string', '"b"']);
    expect(tokens).toContainEqual(['number', '42']);
    expect(tokens).toContainEqual(['literal', 'true']);
  });

  it('tolerates trailing garbage without hanging', () => {
    expect(() => contents('{ "x": ]]]', 'json')).not.toThrow();
  });
});

describe('markdown', () => {
  it('highlights headings, code spans and links', () => {
    expect(contents('# Hello', 'markdown')).toContainEqual(['heading', '# Hello']);
    expect(contents('use `npm test` now', 'markdown')).toContainEqual(['code', '`npm test`']);
    expect(contents('[docs](https://x.y)', 'markdown')).toContainEqual([
      'link',
      '[docs](https://x.y)'
    ]);
  });

  it('does not italicize snake_case_words', () => {
    const tokens = contents('use snake_case_name here', 'markdown');
    expect(tokens.some(([t]) => t === 'emphasis')).toBe(false);
    expect(tokens.map(([, c]) => c).join('')).toBe('use snake_case_name here');
  });

  it('does not bold dunder_words either', () => {
    expect(contents('a __dunder__ b', 'markdown')).toContainEqual(['strong', '__dunder__']);
    expect(contents('a __b__ c d__e__f', 'markdown').filter(([t]) => t === 'strong')).toHaveLength(
      1
    );
  });

  it('still highlights real emphasis and strong', () => {
    expect(contents('a *b* c', 'markdown')).toContainEqual(['emphasis', '*b*']);
    expect(contents('a **b** c', 'markdown')).toContainEqual(['strong', '**b**']);
  });

  it('embeds the fenced language', () => {
    const tokens = contents('```js\nconst x = 1\n```', 'markdown');
    expect(tokens).toContainEqual(['keyword', 'const']);
    expect(tokens).toContainEqual(['code', '```js']);
    expect(tokens).toContainEqual(['code', '```']);
  });

  it('unknown fence info strings degrade to plaintext', () => {
    const tokens = contents('```madeuplang\nconst x = 1\n```', 'markdown');
    expect(tokens.some(([t, c]) => t === 'keyword' && c === 'const')).toBe(false);
  });
});

describe('bash', () => {
  it('colors keywords, variables and comments', () => {
    const tokens = contents('echo "hi $NAME" # greet', 'bash');
    expect(tokens).toContainEqual(['keyword', 'echo']);
    expect(tokens).toContainEqual(['variable', '$NAME']);
    expect(tokens).toContainEqual(['comment', '# greet']);
  });

  it('keeps single-quoted strings fully literal', () => {
    expect(contents("echo '$NAME'", 'bash')).toContainEqual(['string', "'$NAME'"]);
  });

  it('expands ${VAR} and $1 inside double quotes', () => {
    const tokens = contents('echo "${HOME}/bin $1"', 'bash');
    expect(tokens).toContainEqual(['variable', '${HOME}']);
    expect(tokens).toContainEqual(['variable', '$1']);
  });
});

describe('yaml', () => {
  it('colors keys, numbers and comments', () => {
    const tokens = contents('replicas: 3 # wow', 'yaml');
    expect(tokens).toContainEqual(['property', 'replicas']);
    expect(tokens).toContainEqual(['number', '3']);
    expect(tokens).toContainEqual(['comment', '# wow']);
  });

  it('array indent keys still work after a newline', () => {
    const tokens = contents('name: app\nreplicas: 3', 'yaml');
    expect(tokens.filter(([t]) => t === 'property')).toHaveLength(2);
  });
});
