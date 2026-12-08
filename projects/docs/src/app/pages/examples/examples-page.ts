import { Component, computed, input } from '@angular/core';
import { PageNav } from '../../site/page-nav';
import { PageFrame } from '../page-frame';
import { ViewOutlet } from '../preview/view';
import { exampleNames } from '../preview/views';
import { ExamplesNav } from './examples-nav';
import { ThemeSelector } from './theme-selector';

// Upstream's app/(app)/examples/layout.tsx. Its dashboard, tasks, playground and authentication
// apps are not ported, so a name that is not one of the six examples shows the first of them.
@Component({
  selector: 'docs-examples-page',
  imports: [ExamplesNav, PageFrame, PageNav, ThemeSelector, ViewOutlet],
  host: { class: 'flex flex-1 flex-col' },
  template: `
    <docs-page-frame
      class="grow-0"
      heading="The Foundation for your Design System"
      description="A set of beautifully designed components that you can customize, extend, and build on. Start here then make it your own. Open Source. Open Code."
    />
    <div sitePageNav id="examples" class="hidden md:flex">
      <docs-examples-nav class="flex-1 overflow-hidden" [active]="shown()" />
      <docs-theme-selector class="mr-4 hidden md:flex" />
    </div>
    <div class="container-wrapper flex flex-1 flex-col section-soft pb-6">
      <div class="container flex flex-1 scroll-mt-20 flex-col theme-container">
        <div class="flex flex-col overflow-hidden rounded-lg border bg-background bg-clip-padding md:flex-1 xl:rounded-xl">
          <docs-view [name]="shown()" />
        </div>
      </div>
    </div>
  `,
})
export class ExamplesPage {
  /** The `:name` route parameter. */
  readonly name = input.required<string>();

  protected readonly shown = computed(() => {
    const name = this.name();
    return exampleNames.find((example) => example === name) ?? exampleNames[0];
  });
}
