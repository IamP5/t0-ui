import { Component, computed, inject, input, resource } from '@angular/core';
import { Highlighter, type HighlightLine } from '@/lib/highlighter';
import type { HighlightedCode } from '../../docs/content/types';
import { CodeFigure } from '../../docs/code/code-figure';
import { plainCode } from '../../docs/code/plain-code';
import { lazy } from '../../shell/lazy';

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttribute = (text: string) => escapeHtml(text).replace(/"/g, '&quot;');

/** Tokens in the shape of generated code: a span for each token, its two theme colors in its style. */
function toHtml(line: HighlightLine): string {
  return line
    .map(({ content, style }) => {
      if (!style) return escapeHtml(content);
      const css = Object.entries(style).map(([name, value]) => `${name}:${value}`).join(';');
      return `<span style="${escapeAttribute(css)}">${escapeHtml(content)}</span>`;
    })
    .join('');
}

// The body of upstream's ChartCodeViewer: the card's file, highlighted once the panel opens.
@Component({
  selector: 'docs-chart-code',
  imports: [CodeFigure],
  host: { class: 'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden p-4' },
  template: `
    <figure
      [docsCodeFigure]="code()"
      [title]="name()"
      [label]="'code of ' + name()"
      lineNumbers
      class="mx-0 mt-0 flex h-auto min-h-0 min-w-0 flex-1 flex-col overflow-hidden *:[pre]:min-h-0 *:[pre]:flex-1 md:[&>button]:right-10"
    ></figure>
  `,
})
export class ChartCode {
  readonly name = input.required<string>();
  readonly source = input.required<string>();

  readonly #highlighter = inject(Highlighter);
  readonly #lines = resource({
    params: () => this.source() || undefined,
    loader: ({ params }) => lazy(() => this.#highlighter.highlight(params.replace(/\n+$/, ''), 'typescript')),
  });

  protected readonly code = computed<HighlightedCode>(() => {
    const plain = plainCode(this.source(), 'ts');
    const lines = this.#lines.hasValue() ? this.#lines.value() : null;
    return lines ? { ...plain, lines: lines.map(toHtml) } : plain;
  });
}
