import { bash } from './bash.js';
import { css } from './css.js';
import { html } from './html.js';
import { javascript } from './javascript.js';
import { json } from './json.js';
import { markdown } from './markdown.js';
import { plaintext } from './plaintext.js';
import { typescript } from './typescript.js';
import { yaml } from './yaml.js';

/** All built-in languages in registration order. */
export const builtinLanguages = [
  javascript,
  typescript,
  css,
  html,
  json,
  markdown,
  bash,
  yaml,
  plaintext
] as const;

export { bash, css, html, javascript, json, markdown, plaintext, typescript, yaml };
