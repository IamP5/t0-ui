import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScrollArea, ScrollAreaScrollbar } from '@/components/ui/scroll-area/scroll-area';
import { exampleNames } from '../preview/views';

interface ExampleLink {
  readonly label: string;
  readonly path: string;
  /** The example's registry name. Upstream's first link, to the home page, has none. */
  readonly name?: string;
}

const label = (name: string) =>
  name
    .replace(/-example$/, '')
    .split('-')
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');

const LINKS: readonly ExampleLink[] = [
  { label: 'Examples', path: '/' },
  ...exampleNames.map((name) => ({ label: label(name), path: `/examples/${name}`, name })),
];

// Upstream's components/examples-nav.tsx, listing the examples this port ships.
@Component({
  selector: 'docs-examples-nav',
  imports: [RouterLink, ScrollArea, ScrollAreaScrollbar],
  host: { class: 'flex items-center' },
  template: `
    <nav t0ScrollArea aria-label="Examples" class="max-w-[96%] md:max-w-[600px] lg:max-w-none">
      <div class="flex w-max items-center">
        @for (link of links; track link.path) {
          <a
            [routerLink]="link.path"
            [attr.data-active]="link.name === active()"
            [attr.aria-current]="link.name === active() ? 'page' : null"
            class="flex h-7 items-center justify-center gap-2 px-4 text-center text-base font-medium text-muted-foreground transition-colors hover:text-primary data-[active=true]:text-primary"
            >{{ link.label }}</a
          >
        }
      </div>
      <div t0ScrollAreaScrollbar orientation="horizontal" class="invisible"></div>
    </nav>
  `,
})
export class ExamplesNav {
  /** The registry name of the example on screen. */
  readonly active = input.required<string>();

  protected readonly links = LINKS;
}
