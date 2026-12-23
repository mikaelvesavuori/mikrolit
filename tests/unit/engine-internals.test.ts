import { describe, expect, it } from 'vitest';
import { compileLanguage, scanGroupSpans } from '../../src/engine.js';
import type { LanguageDefinition } from '../../src/types.js';

const must = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) throw new Error('expected a value in test');
  return value;
};

describe('scanGroupSpans', () => {
  it('recovers absolute spans sequentially', () => {
    const m = must(/^([ \t]*)([\w-]+)/m.exec('  hello-world'));
    expect(scanGroupSpans(m[0], m)).toEqual([undefined, [0, 2], [2, 13]]);
  });

  it('returns undefined for empty groups', () => {
    const m = must(/()([\w]+)/.exec('abc'));
    expect(scanGroupSpans(m[0], m)).toEqual([undefined, undefined, [0, 3]]);
  });

  it('returns null when a group cannot be located', () => {
    const m = {
      0: 'whole',
      1: 'zzz',
      2: 'whole-ish',
      length: 3,
      index: 0
    } as unknown as RegExpMatchArray;
    expect(scanGroupSpans(m[0], m)).toBeNull();
  });

  it('matches the d-flag indices on the same input', () => {
    const regex = /^([ \t-]*)("(?:[^"]*)"|'[^']*'|[\w.-]+)(?=[ \t]*:)/m;
    const source = '  - name: x';
    const withD = new RegExp(regex.source, `${regex.flags.replace(/[gy]/g, '')}yd`);
    const withoutD = new RegExp(regex.source, `${regex.flags.replace(/[gy]/g, '')}y`);
    const mD = must(withD.exec(source));
    const mNoD = must(withoutD.exec(source));
    const scanned = scanGroupSpans(mNoD[0], mNoD);
    const indices = must(mD.indices);
    expect(scanned).toEqual([undefined, ...indices.slice(1)]);
  });
});

describe('compileLanguage', () => {
  it('adds sticky flag and caches compilation', () => {
    const def: LanguageDefinition = {
      name: 'cache-test',
      states: { root: [{ regex: /abc/, token: '' }] }
    };
    const compiled = compileLanguage(def);
    expect(compiled.states.root[0].regex.sticky).toBe(true);
    expect(compileLanguage(def)).toBe(compiled);
  });

  it('strips g and y flags from user regexes', () => {
    const def: LanguageDefinition = {
      name: 'flags-test',
      states: { root: [{ regex: /abc/gy, token: '' }] }
    };
    expect(compileLanguage(def).states.root[0].regex.flags).toBe('y');
  });
});
