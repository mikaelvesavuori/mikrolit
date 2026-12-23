import type { LanguageDefinition, LanguageRule, Token } from '../types.js';

const content: LanguageRule[] = [
  { regex: /\s+/, token: '' },
  { regex: /<!--[\s\S]*?-->/, token: 'comment' },
  { regex: /<!--[\s\S]*/, token: 'comment' }, // unterminated comment runs to EOF
  { regex: /<!DOCTYPE[^>]*>/i, token: 'keyword' },
  {
    regex: /<\/?(?=[a-zA-Z!])/,
    token: 'punctuation',
    push: 'tag',
    onMatch: (m, frame) => {
      frame.data.closing = m[0] === '</';
    }
  },
  { regex: /&[a-zA-Z#][\w#]*;?/, token: 'entity' },
  { regex: /[^<&]+/, token: '' },
  { regex: /&/, token: '' }
];

const afterEquals = (prev: Token | null): boolean => prev?.type === 'operator';
const notAfterEquals = (prev: Token | null): boolean => prev?.type !== 'operator';
const justOpenedTag = (prev: Token | null): boolean =>
  prev?.type === 'punctuation' && (prev.content === '<' || prev.content === '</');

const tag: LanguageRule[] = [
  { regex: /\s+/, token: '' },
  {
    regex: /[a-zA-Z][\w-]*/,
    token: 'tag',
    onMatch: (m, frame) => {
      if (!frame.data.closing) frame.data.tag = m[0].toLowerCase();
    },
    when: justOpenedTag
  },
  { regex: /[a-zA-Z-_:][\w.-]*/, token: 'attribute', when: notAfterEquals },
  { regex: /"[^"]*"/, token: 'string' },
  { regex: /'[^']*'/, token: 'string' },
  { regex: /[^\s=>/"']+/, token: 'string', when: afterEquals }, // unquoted attribute value
  {
    regex: /\/>/,
    token: 'punctuation',
    pop: true,
    onMatch: (_m, frame) => {
      frame.data.selfClosing = true;
    }
  },
  {
    regex: />/,
    token: 'punctuation',
    pop: true,
    embed: (_m, frame) => {
      if (frame.data.closing || frame.data.selfClosing) return null;
      const tagName = frame.data.tag as string | undefined;
      if (tagName === 'script') return { lang: 'javascript', end: /<\/script\s*>/i };
      if (tagName === 'style') return { lang: 'css', end: /<\/style\s*>/i };
      return null;
    }
  },
  { regex: /=/, token: 'operator' },
  { regex: /\//, token: 'punctuation' }
];

/** HTML with embedded JavaScript (`<script>`) and CSS (`<style>`) highlighting. */
export const html: LanguageDefinition = {
  name: 'html',
  aliases: ['html', 'htm', 'svg', 'xml'],
  states: { root: content, tag }
};

export default html;
