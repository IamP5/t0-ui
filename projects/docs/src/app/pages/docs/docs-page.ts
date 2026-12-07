import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

const TITLE_CASE = /(^|-)([a-z])/g;

// Stands in for every docs page until the docs layout lands. `data-slot="docs"` hides the footer, as upstream does.
@Component({
  selector: 'docs-docs-page',
  host: { class: 'contents' },
  template: `
    <div class="container-wrapper flex flex-1 flex-col px-2">
      <div data-slot="docs" class="flex scroll-mt-24 items-stretch pb-8 text-[1.05rem] sm:text-[15px] xl:w-full">
        <div class="flex min-w-0 flex-1 flex-col">
          <div class="mx-auto flex w-full max-w-160 min-w-0 flex-1 flex-col gap-6 px-4 py-6 text-neutral-800 md:px-0 lg:py-8 dark:text-neutral-300">
            <h1 class="scroll-m-24 text-3xl font-semibold tracking-tight sm:text-3xl">{{ title() }}</h1>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DocsPage {
  readonly #segments = toSignal(inject(ActivatedRoute).url, { requireSync: true });
  protected readonly title = computed(() => {
    const slug = this.#segments().at(-1)?.path ?? 'introduction';
    return slug.replace(TITLE_CASE, (_, dash: string, letter: string) => (dash ? ' ' : '') + letter.toUpperCase());
  });
}
