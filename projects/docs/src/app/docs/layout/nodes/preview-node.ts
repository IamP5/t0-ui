import { NgComponentOutlet } from '@angular/common';
import { Component, input, resource } from '@angular/core';
import type { PreviewNode } from '../../content/types';

// The live example in a plain frame, with no code under it.
@Component({
  selector: 'docs-preview-node',
  imports: [NgComponentOutlet],
  host: { class: 'contents' },
  template: `
    <div
      class="not-typeset my-6 flex min-h-56 justify-center-safe overflow-x-auto rounded-xl border p-6 data-[align=center]:items-center-safe data-[align=end]:items-end data-[align=start]:items-start sm:p-10"
      [attr.data-align]="node().align"
    >
      @if (example.hasValue()) {
        @if (example.value(); as component) {
          <ng-container *ngComponentOutlet="component" />
        } @else {
          <p class="text-sm text-muted-foreground">No example is named {{ node().name }}.</p>
        }
      }
    </div>
  `,
})
export class PreviewNodeView {
  readonly node = input.required<PreviewNode>();

  protected readonly example = resource({
    params: () => this.node().name,
    loader: async ({ params }) => {
      const { findExample } = await import('../../../examples');
      return (await findExample(params)?.component()) ?? null;
    },
  });
}
