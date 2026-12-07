import { Component, booleanAttribute, input, linkedSignal } from '@angular/core';
import { Collapsible, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import { Separator } from '@/components/ui/separator/separator';
import type { HighlightedCode } from '../content/types';
import { CodeFigure } from './code-figure';

// The source of a file: upstream's ComponentSource inside its CodeCollapsibleWrapper. A long file
// opens cut to a fixed height, and one control shows the rest.
@Component({
  selector: 'docs-component-source',
  imports: [CodeFigure, Collapsible, CollapsibleTrigger, Separator],
  host: { class: 'contents' },
  template: `
    @if (collapsible()) {
      <div
        t0Collapsible
        class="group/collapsible not-typeset relative mt-6 md:-mx-1"
        [open]="open()"
        (openChange)="open.set($event)"
      >
        <div class="absolute top-1.5 right-9 z-10 flex items-center">
          <button
            t0CollapsibleTrigger
            variant="ghost"
            size="sm"
            class="h-7 rounded-md px-2 text-muted-foreground"
            [attr.aria-label]="(open() ? 'Collapse ' : 'Expand ') + label()"
          >
            {{ open() ? 'Collapse' : 'Expand' }}
          </button>
          <div t0Separator orientation="vertical" class="mx-1.5 h-4!"></div>
        </div>
        <!-- The registry's panel part hides a closed panel. Upstream keeps it on screen and cuts it, so the content is a plain element. -->
        <div data-slot="code-collapsible-content" class="relative overflow-hidden" [class.max-h-64]="!open()">
          <figure
            [docsCodeFigure]="code()"
            class="mt-0 md:mx-0 *:[pre]:max-h-96"
            [title]="title()"
            [label]="label()"
            [lineNumbers]="lineNumbers()"
            [highlight]="highlight()"
            [maxLines]="maxLines()"
          ></figure>
        </div>
        @if (!open()) {
          <!-- A second way to the same action for a pointer. The button above is the one a keyboard, a screen reader and an agent use. -->
          <button
            type="button"
            aria-hidden="true"
            tabindex="-1"
            class="absolute inset-x-0 -bottom-2 flex h-20 items-center justify-center rounded-b-lg bg-linear-to-b from-code/70 to-code text-sm text-muted-foreground"
            (click)="open.set(true)"
          >
            Expand
          </button>
        }
      </div>
    } @else {
      <figure
        [docsCodeFigure]="code()"
        class="*:[pre]:max-h-96"
        [title]="title()"
        [label]="label()"
        [lineNumbers]="lineNumbers()"
        [highlight]="highlight()"
        [maxLines]="maxLines()"
      ></figure>
    }
  `,
})
export class ComponentSource {
  readonly code = input.required<HighlightedCode>();
  /** The file's path, drawn as the title. */
  readonly title = input<string | null>(null);
  /** The words that tell this block from the others of the page, such as "code 2". */
  readonly label = input.required<string>();
  readonly lineNumbers = input(false, { transform: booleanAttribute });
  readonly highlight = input<readonly number[]>([]);
  /** Shows only the first lines, and copies only them. */
  readonly maxLines = input<number | null>(null);
  /** Cuts the block to a fixed height until the reader expands it. */
  readonly collapsible = input(true, { transform: booleanAttribute });

  protected readonly open = linkedSignal(() => !this.collapsible());
}
