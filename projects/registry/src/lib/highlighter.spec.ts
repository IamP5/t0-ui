import { TestBed } from '@angular/core/testing';

import { Highlighter, type HighlightLine } from './highlighter';

const text = (lines: readonly HighlightLine[]) => lines.map((line) => line.map((token) => token.content).join(''));

describe('Highlighter', () => {
  const highlighter = () => TestBed.inject(Highlighter);

  it('returns one entry per line, with every character of the code', async () => {
    const code = 'const a = 1\n\nexport const b = `x`';
    const lines = await highlighter().highlight(code, 'typescript');
    expect(text(lines!)).toEqual(code.split('\n'));
    expect(lines![1]).toEqual([]);
  });

  it('gives each token the color of the light and of the dark theme', async () => {
    const lines = await highlighter().highlight('const a = 1', 'typescript');
    for (const token of lines![0]) {
      expect(token.style).toEqual({
        '--shiki-light': expect.stringMatching(/^#/),
        '--shiki-dark': expect.stringMatching(/^#/),
      });
    }
    const keyword = lines![0][0];
    expect(keyword.content).toBe('const');
    expect(keyword.style!['--shiki-light']).not.toBe(keyword.style!['--shiki-dark']);
  });

  it('resolves an alias and ignores case', async () => {
    const lines = await highlighter().highlight('const a = 1', 'TS');
    expect(lines).toEqual(await highlighter().highlight('const a = 1', 'typescript'));
  });

  it('resolves to null for a language that is not listed', async () => {
    expect(await highlighter().load('klingon')).toBeNull();
    expect(await highlighter().highlight('nuqneH', 'klingon')).toBeNull();
    expect(await highlighter().load('constructor')).toBeNull();
  });

  it('continues from the grammar state it returned', async () => {
    const language = (await highlighter().load('typescript'))!;
    const whole = language.highlight('/* a\nb */\nconst c = 1').lines;
    const first = language.highlight('/* a');
    const rest = language.highlight('b */\nconst c = 1', first.state);
    expect([...first.lines, ...rest.lines]).toEqual(whole);
    expect(rest.lines[0]).not.toEqual(language.highlight('b */').lines[0]);
  });

  it('colors ANSI escapes and drops them from the text', async () => {
    const lines = await highlighter().highlight('\u001b[32mok\u001b[0m done\n\u001b[31mfail\u001b[0m', 'ansi');
    expect(text(lines!)).toEqual(['ok done', 'fail']);
    expect(lines![0][0].style!['--shiki-light']).not.toBe(lines![1][0].style!['--shiki-light']);
  });
});
