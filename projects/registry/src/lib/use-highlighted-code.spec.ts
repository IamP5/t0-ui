import { Injectable, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Highlighter, type HighlightLine } from './highlighter';
import { highlightedCode } from './use-highlighted-code';

/** The real highlighter, recording every load it starts and every piece of code it is asked to tokenize. */
@Injectable()
class RecordingHighlighter extends Highlighter {
  readonly tokenized: string[] = [];
  readonly loads: Promise<unknown>[] = [];

  override load(language: string) {
    const load = this.record(language);
    this.loads.push(load);
    return load;
  }

  private async record(language: string) {
    const real = await super.load(language);
    return (
      real && {
        highlight: (...args: Parameters<typeof real.highlight>) => {
          this.tokenized.push(args[0]);
          return real.highlight(...args);
        },
      }
    );
  }
}

const text = (lines: readonly HighlightLine[]) => lines.map((line) => line.map((token) => token.content).join(''));
const isHighlighted = (lines: readonly HighlightLine[]) => lines.some((line) => line.some((token) => token.style));

function setup(initial: string, initialLanguage = 'typescript') {
  TestBed.configureTestingModule({ providers: [{ provide: Highlighter, useClass: RecordingHighlighter }] });
  const value = signal(initial);
  const language = signal(initialLanguage);
  const lines = TestBed.runInInjectionContext(() => highlightedCode(value, language));
  const recorder = TestBed.inject(Highlighter) as RecordingHighlighter;
  // Waits for the loads themselves and not for a deadline, so a slow machine cannot fail it. The
  // first tick runs the effect that starts the load, and the second shows what it gave.
  const loaded = async () => {
    TestBed.tick();
    await Promise.all(recorder.loads);
    TestBed.tick();
    expect(isHighlighted(lines())).toBe(true);
  };
  return { value, language, lines, recorder, loaded };
}

describe('highlightedCode', () => {
  it('is plain text until the language has loaded, then the highlighted lines', async () => {
    const code = 'const a = 1\n\nconst b = 2';
    const { lines, loaded } = setup(code);
    expect(lines()).toEqual([[{ content: 'const a = 1' }], [], [{ content: 'const b = 2' }]]);

    await loaded();
    expect(lines()).toEqual(await TestBed.inject(Highlighter).highlight(code, 'typescript'));
  });

  it('drops one trailing newline, which would render as an extra empty line', async () => {
    const { lines, loaded } = setup('const a = 1\n');
    expect(text(lines())).toEqual(['const a = 1']);
    await loaded();
    expect(text(lines())).toEqual(['const a = 1']);
  });

  it('stays plain text for a language that is not listed', async () => {
    const { lines, recorder } = setup('nuqneH', 'klingon');
    TestBed.tick();
    await recorder.load('klingon');
    await Promise.resolve();
    expect(lines()).toEqual([[{ content: 'nuqneH' }]]);
  });

  it('tokenizes only the last line again while the code streams', async () => {
    const { value, lines, recorder, loaded } = setup('const a = 1\nconst b = 2\nx');
    await loaded();

    recorder.tokenized.length = 0;
    for (const char of ' = 3') {
      value.update((code) => code + char);
      lines();
    }
    expect(recorder.tokenized).toEqual(['x ', 'x =', 'x = ', 'x = 3']);

    recorder.tokenized.length = 0;
    value.update((code) => code + '\ny');
    lines();
    expect(recorder.tokenized).toEqual(['x = 3', 'y']);
  });

  it('gives streamed code the same lines as the same code in one piece', async () => {
    const code = '/* a\nb */\nconst c = `\n${1}`\n';
    const { value, lines, loaded } = setup('/');
    await loaded();
    for (const char of code.slice(1)) {
      value.update((current) => current + char);
      lines();
    }
    expect(lines()).toEqual(await TestBed.inject(Highlighter).highlight(code.slice(0, -1), 'typescript'));
  });

  it('starts over when the code changes anywhere but its end', async () => {
    const { value, lines, recorder, loaded } = setup('const a = 1\nconst b = 2');
    await loaded();

    recorder.tokenized.length = 0;
    value.set('let a = 1\nconst b = 2');
    expect(lines()).toEqual(await TestBed.inject(Highlighter).highlight('let a = 1\nconst b = 2', 'typescript'));
    expect(recorder.tokenized.slice(0, 2)).toEqual(['let a = 1', 'const b = 2']);
  });

  it('falls back to plain text while a new language loads, then highlights as that language', async () => {
    const { language, lines, loaded } = setup('a: 1');
    await loaded();

    language.set('yaml');
    expect(lines()).toEqual([[{ content: 'a: 1' }]]);
    await loaded();
    expect(lines()).toEqual(await TestBed.inject(Highlighter).highlight('a: 1', 'yaml'));
  });
});
