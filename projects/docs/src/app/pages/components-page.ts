import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { componentNames } from '../examples';

@Component({
  selector: 'docs-components-page',
  imports: [RouterLink],
  template: `
    <div class="motion-enter grid gap-10">
      <header class="grid max-w-2xl gap-2">
        <h1 class="text-3xl font-semibold tracking-tight">Components</h1>
        <p class="text-muted-foreground">
          Each component page shows one demo, its install command, its source and every variant.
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
    </div>
  `,
})
export class ComponentsPage {
  protected readonly names = componentNames;
}
