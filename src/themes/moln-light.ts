import type { Theme } from '../types.js';

/**
 * Moln Light — the MikroSuite Builder light theme, native to molnos-console.
 * @description Built from the console's own design tokens: the code pane background
 * (`--color-bg-tertiary` #f5f5f5), the primary text (`--color-text-primary` #1a1a1a),
 * the muted gutter/comment color (`--color-text-muted` #6b6b6b), and the GitHub Primer
 * syntax palette the console already ships (keywords #cf222e, strings #0a3069,
 * numbers #0550ae, functions #8250df, tags #116329).
 */
export const molnLight: Theme = {
  name: 'moln-light',
  type: 'light',
  foreground: '#1a1a1a',
  background: '#f5f5f5',
  colors: {
    comment: '#6b6b6b',
    string: '#0a3069',
    escape: '#0550ae',
    regexp: '#0a3069',
    number: '#0550ae',
    keyword: '#cf222e',
    literal: '#0550ae',
    type: '#953800',
    function: '#8250df',
    variable: '#1a1a1a',
    property: '#0550ae',
    tag: '#116329',
    attribute: '#0550ae',
    selector: '#116329',
    'at-rule': '#cf222e',
    operator: '#cf222e',
    punctuation: '#4a4a4a',
    entity: '#953800',
    heading: '#0550ae',
    strong: '#1a1a1a',
    emphasis: '#4a4a4a',
    link: '#0969da',
    code: '#0a3069',
    list: '#cf222e',
    important: '#cf222e'
  },
  styles: {
    comment: 'italic',
    heading: 'bold',
    strong: 'bold',
    emphasis: 'italic',
    important: 'bold'
  }
};

export default molnLight;
