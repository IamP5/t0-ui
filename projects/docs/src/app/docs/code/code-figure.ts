import { Component, booleanAttribute, computed, input } from '@angular/core';
import { LucideFile } from '@lucide/angular';
import type { ClassValue } from 'clsx';
import { CodeBlockCopyButton } from '@/components/ui/code-block/code-block';
import { cn } from '@/lib/utils';
import { CHROME_BUTTON } from '../../site/config';
import { SiteIcon } from '../../site/icons';
import type { HighlightedCode } from '../content/types';
import { CodeLines } from './code-lines';
import { languageIcon } from './language-icon';

/**
 * Upstream's `[data-rehype-pretty-code-figure]` rule: the box of every code block. It sets the font size alone, so the line height comes from the page.
 * Upstream's typeset comes later in the same layer, so its `figure` rule sets the margins of a figure that it reaches, one with no `not-typeset`
 * ancestor: the last two classes. The typeset of this repo has no specificity and cannot win over the first margins itself.
 */
export const CODE_FIGURE = cn(
  'not-typeset relative -mx-1 mt-6 overflow-hidden rounded-2xl bg-code text-[length:var(--text-sm)] text-code-foreground outline-none',
  '[.typeset_&:not(:where(.not-typeset_*,[data-not-typeset]_*))]:mx-0 [.typeset_&:not(:where(.not-typeset_*,[data-not-typeset]_*))]:mt-(--typeset-flow)',
);

/** Upstream's CopyButton, placed in the corner of a figure. */
export const CODE_COPY_BUTTON = cn('absolute top-3 right-2 z-10 size-7 bg-code hover:opacity-100 focus-visible:opacity-100', CHROME_BUTTON);

// One block of code: upstream's figure with its title, its copy button and its lines.
@Component({
  selector: 'figure[docsCodeFigure]',
  imports: [CodeBlockCopyButton, CodeLines, LucideFile, SiteIcon],
  host: { 'data-rehype-pretty-code-figure': '', '[class]': 'classes()' },
  template: `
    @if (title(); as title) {
      <figcaption
        data-rehype-pretty-code-title
        [attr.data-language]="code().lang"
        class="flex items-center gap-2 border-b border-border/30 px-4 py-2.5 font-mono text-[length:var(--text-sm)] text-code-foreground [.typeset_figure:not(:where(.not-typeset_*,[data-not-typeset]_*))>&]:text-[0.875em] [&_svg]:size-4 [&_svg]:text-code-foreground [&_svg]:opacity-70"
      >
        <!-- The long class is the font size that upstream's typeset gives the caption of a figure it reaches. -->
        @if (icon(); as icon) {
          <svg [siteIcon]="icon" class="fill-foreground" />
        } @else {
          <svg lucideFile aria-hidden="true" />
        }
        {{ title }}
      </figcaption>
    }
    <button
      t0CodeBlockCopyButton
      size="icon-sm"
      [value]="copied()"
      [aria-label]="'Copy ' + label()"
      [class]="[copyButton, title() ? 'top-1.5' : '']"
    ></button>
    <pre
      [attr.data-language]="code().lang"
      class="scrollbar-none min-w-0 overflow-x-auto overflow-y-auto overscroll-x-contain overscroll-y-auto px-4 py-3.5 outline-none has-data-highlighted-line:px-0 has-data-line-numbers:px-0"
    ><code [docsCodeLines]="code()" [lineNumbers]="lineNumbers()" [highlight]="highlight()" [maxLines]="maxLines()" [wrap]="wrap()"></code></pre>
  `,
})
export class CodeFigure {
  readonly code = input.required<HighlightedCode>({ alias: 'docsCodeFigure' });
  /** A file name or a caption. A file name picks the icon by its language. */
  readonly title = input<string | null>(null);
  /** What the copy button copies, in words no other block of the page uses. An agent and a screen reader tell the copy buttons apart by it. */
  readonly label = input.required<string>();
  readonly lineNumbers = input(false, { transform: booleanAttribute });
  readonly highlight = input<readonly number[]>([]);
  /** Shows only the first lines, and copies only them. */
  readonly maxLines = input<number | null>(null);
  /** Wraps long lines in place of scrolling. */
  readonly wrap = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly copyButton = CODE_COPY_BUTTON;
  protected readonly classes = computed(() => cn(CODE_FIGURE, this.userClass()));
  protected readonly icon = computed(() => languageIcon(this.code().lang));
  protected readonly copied = computed(() => {
    const { text } = this.code();
    const max = this.maxLines();
    return max === null ? text : text.split('\n').slice(0, max).join('\n');
  });
}
