import type { Theme } from '../types.js';

/**
 * Moln Dark — the MikroSuite Builder dark theme, native to molnos-console.
 * @description Built from the console's own design tokens: the code pane background
 * (`--color-bg-tertiary` #1a1a1a), the primary text (`--color-text-primary` #fafafa),
 * the muted gutter/comment color (`--color-text-muted` #8f8f8f), and the GitHub Primer
 * syntax palette the console already ships (keywords #ff7b72, strings #a5d6ff,
 * numbers #79c0ff, functions #d2a8ff, tags #7ee787).
 */
export const molnDark: Theme = {
  name: 'moln-dark',
  type: 'dark',
  foreground: '#fafafa',
  background: '#1a1a1a',
  colors: {
    comment: '#8f8f8f',
    string: '#a5d6ff',
    escape: '#79c0ff',
    regexp: '#a5d6ff',
    number: '#79c0ff',
    keyword: '#ff7b72',
    literal: '#79c0ff',
    type: '#ffa657',
    function: '#d2a8ff',
    variable: '#fafafa',
    property: '#79c0ff',
    tag: '#7ee787',
    attribute: '#79c0ff',
    selector: '#7ee787',
    'at-rule': '#ff7b72',
    operator: '#ff7b72',
    punctuation: '#d0d0d0',
    entity: '#ffa657',
    heading: '#79c0ff',
    strong: '#fafafa',
    emphasis: '#d0d0d0',
    link: '#a5d6ff',
    code: '#a5d6ff',
    list: '#ff7b72',
    important: '#ff7b72'
  },
  styles: {
    comment: 'italic',
    heading: 'bold',
    strong: 'bold',
    emphasis: 'italic',
    important: 'bold'
  }
};

export default molnDark;
