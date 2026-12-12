import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScrollArea, ScrollAreaScrollbar } from '@/components/ui/scroll-area/scroll-area';
import { exampleNames } from '../preview/views';

interface ExampleLink {
  readonly label: string;
  /** The `:name` of /examples/:name. */
  readonly name: string;
  readonly isNew?: boolean;
}

/** What the first link stands for: the six component examples this registry ships, which upstream does not have. */
export const COMPONENT_EXAMPLES = 'examples';

// Upstream's first link leads to its home page, which draws the same cards. Here it leads to the
// component examples, which have no other way in.
const LINKS: readonly ExampleLink[] = [
  { label: 'Examples', name: COMPONENT_EXAMPLES },
  { label: 'Dashboard', name: 'dashboard' },
  { label: 'Tasks', name: 'tasks' },
  { label: 'Playground', name: 'playground' },
  { label: 'Authentication', name: 'authentication' },
  { label: 'RTL', name: 'rtl', isNew: true },
];

// Upstream's components/examples-nav.tsx.
@Component({
  selector: 'docs-examples-nav',
  imports: [RouterLink, ScrollArea, ScrollAreaScrollbar],
  host: { class: 'flex items-center' },
  template: `
    <nav t0ScrollArea aria-label="Examples" class="max-w-[96%] md:max-w-[600px] lg:max-w-none">
      <div class="flex w-max items-center">
        @for (link of links; track link.name) {
          <a
            [routerLink]="['/examples', link.name === componentExamples ? firstExample : link.name]"
            [attr.data-active]="link.name === active()"
            [attr.aria-current]="link.name === active() ? 'page' : null"
            class="flex h-7 items-center justify-center gap-2 px-4 text-center text-base font-medium text-muted-foreground transition-colors hover:text-primary data-[active=true]:text-primary"
          >
            {{ link.label }}
            @if (link.isNew) {
              <span class="flex size-2 rounded-full bg-blue-500" title="New"></span>
            }
          </a>
        }
      </div>
      <div t0ScrollAreaScrollbar orientation="horizontal" class="invisible"></div>
    </nav>
  `,
})
export class ExamplesNav {
  /** The `:name` of the app on screen, or `COMPONENT_EXAMPLES`. */
  readonly active = input.required<string>();

  protected readonly links = LINKS;
  protected readonly componentExamples = COMPONENT_EXAMPLES;
  protected readonly firstExample = exampleNames[0];
}
