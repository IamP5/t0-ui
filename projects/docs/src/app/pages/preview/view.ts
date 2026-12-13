import { NgComponentOutlet } from '@angular/common';
import { Component, computed, input, resource } from '@angular/core';
import { lazy } from '../../shell/lazy';
import { findView, type View } from './views';

// Draws one block or example by its registry name, and loads its code when it is first drawn.
@Component({
  selector: 'docs-view',
  imports: [NgComponentOutlet],
  host: { class: 'contents' },
  template: `
    @if (!view()) {
      <div class="flex min-h-svh flex-col items-center justify-center gap-2 p-6 text-center">
        <h1 class="text-sm font-medium">{{ name() }}</h1>
        <p class="text-sm text-muted-foreground">No block or example has this name.</p>
      </div>
    } @else if (component.error()) {
      <p role="alert" class="p-6 text-center text-sm font-medium text-muted-foreground">
        "{{ name() }}" did not load. Reload the page to try again.
      </p>
    } @else if (component.value(); as type) {
      <ng-container *ngComponentOutlet="type" />
    }
  `,
})
export class ViewOutlet {
  readonly name = input.required<string>();
  /** Where a name is looked up. The create page passes the views of the components as they are authored. */
  readonly find = input<(name: string) => View | undefined>(findView);

  protected readonly view = computed(() => this.find()(this.name()));
  protected readonly component = resource({
    params: () => this.view(),
    loader: ({ params }) => lazy(() => params.load()),
  });
}
