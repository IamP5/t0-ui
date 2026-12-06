import { describe, expect, it } from 'vitest';

import { FONT_DEFINITIONS } from '../theme/preset';
import { TYPESET_CSS } from './typeset-css';
import { TYPESET_PRESETS, compileTypeset, typesetToCss } from './typeset';

describe('compileTypeset', () => {
  it('maps font slots, rhythm and measure to typeset variables', () => {
    expect(
      compileTypeset({
        body: 'lora',
        heading: 'theme',
        mono: 'jetbrains-mono',
        size: '18px',
        leading: 1.9,
        flow: '2em',
        measure: 60,
      }),
    ).toEqual({
      'typeset-font-body': FONT_DEFINITIONS.lora.stack,
      'typeset-font-heading': 'var(--font-heading)',
      'typeset-font-mono': FONT_DEFINITIONS['jetbrains-mono'].stack,
      'typeset-size': '18px',
      'typeset-leading': '1.9',
      'typeset-flow': '2em',
      'typeset-measure': '28em',
    });
  });

  it('follows the body slot and the theme fonts when asked', () => {
    const vars = compileTypeset(TYPESET_PRESETS.chat);
    expect(vars['typeset-font-body']).toBe('inherit');
    expect(vars['typeset-font-heading']).toBe('var(--typeset-font-body)');
    expect(vars['typeset-font-mono']).toBe('var(--font-mono)');
    expect(vars).not.toHaveProperty('typeset-measure');
  });
});

describe('typesetToCss', () => {
  const css = typesetToCss(TYPESET_PRESETS);

  it('emits one class per typeset after the base stylesheet', () => {
    expect(css.startsWith(TYPESET_CSS)).toBe(true);
    for (const name of Object.keys(TYPESET_PRESETS))
      expect(css).toContain(`:where(.typeset-${name}) {`);
  });

  it('rejects a name that is not a class name', () => {
    expect(() => typesetToCss({ 'Bad Name': TYPESET_PRESETS.docs })).toThrow(RangeError);
  });

  it('keeps every selector at zero specificity inside @layer components', () => {
    expect(css.match(/^@layer components \{$/gm)).toHaveLength(2);
    const selectors = css
      .split('\n')
      .filter((line) => /\{$/.test(line) && !/^\s*@/.test(line))
      .map((line) => line.trim());
    for (const selector of selectors) expect(selector).toMatch(/^&?:where\(/);
  });

  it('leaves components inside a typeset alone, and still styles a typeset inside a component', () => {
    expect(TYPESET_CSS).toContain('.typeset [data-slot], .typeset [data-slot] *))');
    expect(TYPESET_CSS).not.toMatch(/, \[data-slot\]/);
  });
});
