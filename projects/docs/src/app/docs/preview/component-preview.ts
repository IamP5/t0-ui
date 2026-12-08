import { NgComponentOutlet } from '@angular/common';
import { Component, booleanAttribute, input, resource } from '@angular/core';
import type { ClassValue } from 'clsx';
import { plainCode } from '../code/plain-code';
import { ComponentPreviewTabs, type PreviewAlign } from './component-preview-tabs';

// Upstream's ComponentPreview: a live example by its name in the generated examples index, in the
// preview frame with its source. The index loads with the first preview, never with the shell.
@Component({
  selector: 'docs-component-preview',
  imports: [ComponentPreviewTabs, NgComponentOutlet],
  host: { class: 'contents' },
  template: `
    @if (example.hasValue()) {
      @if (example.value(); as found) {
        <div
          docsComponentPreviewTabs
          [align]="align()"
          [chromeless]="chromeless()"
          [code]="hideCode() ? null : found.code"
          [label]="label()"
          [previewClass]="previewClass()"
        >
          <ng-container *ngComponentOutlet="found.component" />
        </div>
      } @else {
        <p class="mt-6 text-sm text-muted-foreground">
          Component
          <code class="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm">{{ name() }}</code>
          not found in registry.
        </p>
      }
    }
  `,
})
export class ComponentPreview {
  /** A key of `examples` in examples/index.ts, such as `button` or `button-outline`. */
  readonly name = input.required<string>();
  readonly align = input<PreviewAlign>('center');
  readonly chromeless = input(false, { transform: booleanAttribute });
  readonly hideCode = input(false, { transform: booleanAttribute });
  /**
   * The words that tell this preview's controls from every other control of the page, such as "preview 2".
   * The example's name is a poor choice: a demo of the button often holds a button named "Button".
   */
  readonly label = input.required<string>();
  /** Classes for the preview area, merged over its own, such as a height for a tall example. */
  readonly previewClass = input<ClassValue>('');

  protected readonly example = resource({
    params: () => this.name(),
    loader: async ({ params: name }) => {
      const example = (await import('../../examples')).findExample(name);
      if (!example) return null;
      const [component, source] = await Promise.all([example.component(), example.source()]);
      return { component, code: plainCode(source, 'ts') };
    },
  });
}
