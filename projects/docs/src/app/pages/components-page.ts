import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { exampleNames } from '../examples';

@Component({
  selector: 'docs-components-page',
  imports: [RouterLink],
  template: `
    <div class="motion-enter grid gap-10">
      <header class="grid max-w-2xl gap-2">
        <h1 class="text-3xl font-semibold tracking-tight">Components</h1>
        <p class="text-muted-foreground">
          Each component page shows one demo, its install command and its source.
        </p>
      </header>
      <ul class="motion-stagger grid gap-2 sm:grid-cols-3 lg:grid-cols-4" aria-label="Components">
        @for (name of names; track name) {
          <li class="motion-enter">
            <a
              [routerLink]="['/components', name]"
              class="motion-effects block rounded-lg border bg-card px-4 py-3 font-medium text-card-foreground capitalize outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {{ name }}
            </a>
          </li>
        }
      </ul>
      <section aria-labelledby="labs-heading" class="grid gap-4">
        <div class="grid gap-1">
          <h2 id="labs-heading" class="text-lg font-semibold">Every variant</h2>
          <p class="text-sm text-muted-foreground">
            Each lab page shows a group of components in all their states, for checking them by hand
            and in tests.
          </p>
        </div>
        <ul class="motion-stagger grid gap-3 sm:grid-cols-3">
          @for (lab of labs; track lab.path) {
            <li class="motion-enter">
              <a
                [routerLink]="lab.path"
                class="motion-effects grid h-full gap-1 rounded-xl border bg-card p-5 text-card-foreground outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span class="font-medium">{{ lab.title }}</span>
                <span class="text-sm text-muted-foreground">{{ lab.text }}</span>
              </a>
            </li>
          }
        </ul>
      </section>
    </div>
  `,
})
export class ComponentsPage {
  protected readonly names = exampleNames;
  protected readonly labs = [
    { path: '/lab/components', title: 'Components', text: 'Button, tabs, accordion and dialog.' },
    {
      path: '/lab/popups',
      title: 'Popups',
      text: 'Menus, popovers, tooltips and other layered parts.',
    },
    { path: '/lab/forms', title: 'Forms', text: 'Inputs, selects, sliders and switches.' },
  ];
}
