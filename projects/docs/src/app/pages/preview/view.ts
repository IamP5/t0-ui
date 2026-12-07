import { NgComponentOutlet } from '@angular/common';
import { Component, computed, input, resource } from '@angular/core';
import { findView } from './views';

// Draws one block or example by its registry name, and loads its code when it is first drawn.
@Component({
  selector: 'docs-view',
  imports: [NgComponentOutlet],
  host: { class: 'contents' },
  template: `
    @if (!view()) {
      <p class="p-6 text-center text-sm font-medium text-muted-foreground">
        No block or example is named "{{ name() }}".
      </p>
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

  protected readonly view = computed(() => findView(this.name()));
  protected readonly component = resource({
    params: () => this.view(),
    loader: ({ params }) => params.load(),
  });
}
