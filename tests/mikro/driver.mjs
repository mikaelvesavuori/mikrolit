// Minimal, deterministic driver for the node-vs-mikro twin.
// Prints a digest of highlighted output for every built-in language + theme.
// The runner byte-diffs the transcripts.
import { generateCSS, highlight, tokenizeCode } from '../../src/index.ts';

const samples = [
  ['javascript', 'const a = 42; // answer\nfunction ask() { return `x${a}`; }'],
  ['typescript', 'interface Site { readonly id: string; deploy(env: "prod"): Promise<void>; }'],
  [
    'html',
    '<div class="card"><script>const x = /re/g;</script><style>.a { color: red }</style></div>'
  ],
  ['css', '@media (min-width: 960px) { .a > a:hover { top: 0 !important } }'],
  ['json', '{ "a": [1, 2.5e3], "ok": true, "nil": null }'],
  ['markdown', '# Title\n\n```js\nconst x = 1;\n```\n\n- [link](https://mikrosuite.com)\n'],
  ['bash', 'echo "hi $NAME" # greet\nif [ -f x ]; then cat x; fi'],
  ['yaml', 'name: app\nreplicas: 3 # prod\ntags:\n  - a\n'],
  ['plaintext', 'a & < b > c\nplain text\n'],
  ['unknown-lang', 'const x = 1']
];

const out = [];
for (const [lang, code] of samples) {
  out.push(`## ${lang}`);
  out.push(highlight(code, { lang, theme: 'moln-dark' }));
  out.push(
    highlight(code, {
      lang,
      theme: 'moln-light',
      style: 'class',
      lineNumbers: true,
      highlightLines: [1]
    })
  );
  out.push(JSON.stringify(tokenizeCode(code, lang)));
}
out.push('## css-gen');
out.push(generateCSS('moln-dark'));
out.push(generateCSS('moln-light', { prefix: 'code' }));
console.log(out.join('\n'));
