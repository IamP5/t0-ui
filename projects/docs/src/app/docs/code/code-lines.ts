import { Component, Directive, ElementRef, booleanAttribute, computed, effect, inject, input } from '@angular/core';
import type { HighlightedCode } from '../content/types';

// Writes one line of code as HTML. The HTML is a build product of scripts/gen-docs.ts, which
// escapes the text of every token, or of `plainCode`, which escapes the whole line. Never bind
// anything else to it: no sanitizer runs.
@Directive({ selector: '[docsCodeLine]' })
export class CodeLine {
  readonly html = input.required<string>({ alias: 'docsCodeLine' });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // An empty line holds a space, as upstream's does, so it keeps its height and a copied selection keeps it.
    effect(() => {
      element.innerHTML = this.html() || ' ';
    });
  }
}

// The lines of a block: upstream's `[data-line]` rules from app/globals.css, written as classes.
// A token is colored by the theme's custom property, so `.dark` recolors it with no second pass.
// A line break follows each line, as in upstream's HTML, so the text of the element is the code. The
// grid does not draw it. Plain text has no grid, so there the lines are inline and the breaks draw.
@Component({
  selector: 'code[docsCodeLines]',
  imports: [CodeLine],
  host: {
    '[attr.data-language]': 'code().lang',
    '[attr.data-line-numbers]': 'lineNumbers() ? "" : null',
    '[attr.data-wrap]': 'wrap() ? "" : null',
    class:
      'grid min-w-full border-0 bg-transparent p-0 font-mono whitespace-pre [font-feature-settings:"liga"_0,"calt"_0] [font-variant-ligatures:none] box-decoration-clone [counter-reset:line] data-wrap:min-w-0 data-wrap:wrap-anywhere data-wrap:whitespace-pre-wrap data-[language=plaintext]:block data-[language=plaintext]:leading-[0.95] data-[language=text]:block data-[language=text]:leading-[0.95]',
  },
  template: `@for (line of lines(); track $index) {<span data-line [attr.data-highlighted-line]="marked().has($index + 1) ? '' : null" [docsCodeLine]="line" class="relative inline-block min-h-[calc(var(--spacing)*0.875)] w-full py-px in-data-line-numbers:before:sticky in-data-line-numbers:before:left-0 in-data-line-numbers:before:inline-block in-data-line-numbers:before:w-16 in-data-line-numbers:before:bg-code in-data-line-numbers:before:pr-6 in-data-line-numbers:before:text-right in-data-line-numbers:before:text-[length:var(--text-sm)] in-data-line-numbers:before:text-code-number in-data-line-numbers:before:content-[counter(line)] in-data-line-numbers:before:[counter-increment:line] in-data-[language=plaintext]:inline in-data-[language=plaintext]:min-h-0 in-data-[language=plaintext]:py-0 in-data-[language=text]:inline in-data-[language=text]:min-h-0 in-data-[language=text]:py-0 data-highlighted-line:bg-code-highlight data-highlighted-line:after:absolute data-highlighted-line:after:top-0 data-highlighted-line:after:left-0 data-highlighted-line:after:h-full data-highlighted-line:after:w-0.5 data-highlighted-line:after:bg-muted-foreground/50 data-highlighted-line:before:bg-code-highlight [&_span]:text-(--shiki-light) dark:[&_span]:text-(--shiki-dark)"></span>{{ $last ? '' : newline }}}`,
})
export class CodeLines {
  readonly code = input.required<HighlightedCode>({ alias: 'docsCodeLines' });
  readonly lineNumbers = input(false, { transform: booleanAttribute });
  /** The lines to mark, counted from 1. */
  readonly highlight = input<readonly number[]>([]);
  /** Shows only the first lines. */
  readonly maxLines = input<number | null>(null);
  readonly wrap = input(false, { transform: booleanAttribute });

  protected readonly lines = computed(() => this.code().lines.slice(0, this.maxLines() ?? undefined));
  protected readonly marked = computed(() => new Set(this.highlight()));
  protected readonly newline = '\n';
}
