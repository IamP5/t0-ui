import { Component, computed, input } from '@angular/core';
import type { HighlightedCode } from '../content/types';
import { CodeFigure } from './code-figure';

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Text a page builds at run time, in the shape of generated code and with no colors. */
export function plainCode(text: string, lang: string): HighlightedCode {
  const code = text.replace(/\n+$/, '');
  return { lang, text: code, lines: code.split('\n').map(escapeHtml) };
}

// Code that exists only at run time, such as the CSS the Create page writes. It is not highlighted,
// because the docs ship no highlighter.
@Component({
  selector: 'docs-plain-code',
  imports: [CodeFigure],
  host: { class: 'block min-w-0' },
  template: `<figure [docsCodeFigure]="shaped()" class="mx-0 mt-0 *:[pre]:max-h-96" [title]="label()" [label]="label()" [wrap]="wrap()"></figure>`,
})
export class PlainCode {
  readonly code = input.required<string>();
  /** The caption, and the words that tell this copy button from the others of the page. A file name picks the icon. */
  readonly label = input.required<string>();
  /** Wraps long lines in place of scrolling, for a one-line command. */
  readonly wrap = input(false);

  protected readonly shaped = computed(() => {
    const label = this.label();
    const dot = label.lastIndexOf('.');
    return plainCode(this.code(), dot > 0 ? label.slice(dot + 1).toLowerCase() : 'plain');
  });
}
