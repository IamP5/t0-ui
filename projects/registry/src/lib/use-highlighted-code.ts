import { computed, effect, inject, linkedSignal, signal, type Signal } from '@angular/core';

import { Highlighter, type HighlightLine, type LanguageHighlighter } from '@/lib/highlighter';

type GrammarState = ReturnType<LanguageHighlighter['highlight']>['state'];

/** The complete lines of the code, highlighted, and the grammar state after the last of them. */
interface Done {
  readonly highlighter: LanguageHighlighter | null;
  readonly text: string;
  readonly lines: readonly HighlightLine[];
  readonly state?: GrammarState;
}

/**
 * The lines of `value`, highlighted as `language`. Plain text until the language has loaded, and
 * for a language that is not listed. Call it in an injection context.
 *
 * Made for code that streams: while `value` only grows, each complete line is tokenized once and
 * only the last line, which is still being written, is tokenized again.
 */
export function highlightedCode(value: () => string, language: () => string): Signal<readonly HighlightLine[]> {
  const service = inject(Highlighter);
  const loaded = signal<{ language: string; highlighter: LanguageHighlighter | null } | null>(null);

  effect((onCleanup) => {
    const requested = language();
    let cancelled = false;
    onCleanup(() => (cancelled = true));
    service.load(requested).then(
      (highlighter) => {
        if (!cancelled) loaded.set({ language: requested, highlighter });
      },
      () => {},
    );
  });

  // A trailing newline would render as an extra empty line.
  const code = computed(() => value().replace(/\n$/, ''));
  const highlighter = computed(() => {
    const current = loaded();
    return current?.language === language() ? current.highlighter : null;
  });

  const done = linkedSignal<{ code: string; highlighter: LanguageHighlighter | null }, Done>({
    source: () => ({ code: code(), highlighter: highlighter() }),
    computation: ({ code, highlighter }, previous) => {
      let next: Done = previous?.value ?? { highlighter: null, text: '', lines: [] };
      if (next.highlighter !== highlighter || !code.startsWith(next.text)) {
        next = { highlighter, text: '', lines: [] };
      }

      const end = code.lastIndexOf('\n') + 1;
      if (highlighter && end > next.text.length) {
        const result = highlighter.highlight(code.slice(next.text.length, end - 1), next.state);
        next = {
          highlighter,
          text: code.slice(0, end),
          lines: [...next.lines, ...result.lines],
          state: result.state,
        };
      }
      return next;
    },
  });

  return computed(() => {
    const { highlighter, text, lines, state } = done();
    if (!highlighter) {
      return code()
        .split('\n')
        .map((line) => (line ? [{ content: line }] : []));
    }
    return [...lines, highlighter.highlight(code().slice(text.length), state).lines[0]];
  });
}
