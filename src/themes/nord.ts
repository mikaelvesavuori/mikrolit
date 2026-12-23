import type { Theme } from '../types.js';

/** Nord — an arctic, bluish palette (https://www.nordtheme.com). */
export const nord: Theme = {
  name: 'nord',
  type: 'dark',
  foreground: '#d8dee9',
  background: '#2e3440',
  colors: {
    comment: '#616e88',
    string: '#a3be8c',
    escape: '#ebcb8b',
    regexp: '#a3be8c',
    number: '#b48ead',
    keyword: '#81a1c1',
    literal: '#b48ead',
    type: '#8fbcbb',
    function: '#88c0d0',
    variable: '#d8dee9',
    property: '#88c0d0',
    tag: '#81a1c1',
    attribute: '#8fbcbb',
    selector: '#8fbcbb',
    'at-rule': '#81a1c1',
    operator: '#81a1c1',
    punctuation: '#d8dee9',
    entity: '#ebcb8b',
    heading: '#88c0d0',
    strong: '#eceff4',
    emphasis: '#d8dee9',
    link: '#8fbcbb',
    code: '#a3be8c',
    list: '#81a1c1',
    important: '#bf616a'
  },
  styles: {
    comment: 'italic',
    heading: 'bold',
    strong: 'bold',
    emphasis: 'italic',
    important: 'bold'
  }
};

export default nord;
