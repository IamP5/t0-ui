import { NgComponentOutlet } from '@angular/common';
import { Component, Directive, booleanAttribute, computed, inject, input, resource } from '@angular/core';
import type { ClassValue } from 'clsx';
import { ComponentPreviewTabs, type PreviewAlign } from './component-preview-tabs';
import type { Direction } from './language';

// A live example and its source, by its name in the generated examples index. The index loads with
// the first example a page asks for, never with the shell.
@Directive({ selector: '[docsExample]', exportAs: 'docsExample' })
export class ExampleLoader {
  /** A key of `examples` in examples/index.ts, such as `button` or `button-outline`. */
  readonly name = input.required<string>({ alias: 'docsExample' });

  readonly #example = resource({
    params: () => this.name(),
    loader: async ({ params: name }) => {
      const example = (await import('../../examples')).findExample(name);
      if (!example) return null;
      const [component, code] = await Promise.all([example.component(), example.source()]);
      return { component, code };
    },
  });

  /** The example once it has loaded. */
  readonly found = computed(() => (this.#example.hasValue() ? (this.#example.value() ?? undefined) : undefined));
  /** True once the index has loaded and holds no example of this name. */
  readonly missing = computed(() => this.#example.hasValue() && this.#example.value() === null);
}

/** What upstream's ComponentPreview draws for a name its registry does not hold. */
@Component({
  selector: 'p[docsExampleMissing]',
  host: { class: 'mt-6 text-sm text-muted-foreground' },
  template: `
    Component
    <code class="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm">{{ name() }}</code>
    not found in registry.
  `,
})
export class ExampleMissing {
  readonly name = input.required<string>({ alias: 'docsExampleMissing' });
}

// Upstream's ComponentPreview, for a page that writes its own template: the example in the preview
// frame with its source. A docs page draws the same frame from a `::preview` node, in doc-nodes.ts.
@Component({
  selector: 'docs-component-preview',
  imports: [ComponentPreviewTabs, ExampleMissing, NgComponentOutlet],
  hostDirectives: [{ directive: ExampleLoader, inputs: ['docsExample: name'] }],
  host: { class: 'contents' },
  template: `
    @if (example.found(); as found) {
      <div
        docsComponentPreviewTabs
        [align]="align()"
        [chromeless]="chromeless()"
        [code]="hideCode() ? null : found.code"
        [direction]="direction()"
        [label]="label()"
        [previewClass]="previewClass()"
      >
        <ng-container *ngComponentOutlet="found.component" />
      </div>
    } @else if (example.missing()) {
      <p [docsExampleMissing]="example.name()"></p>
    }
  `,
})
export class ComponentPreview {
  readonly align = input<PreviewAlign>('center');
  readonly chromeless = input(false, { transform: booleanAttribute });
  readonly direction = input<Direction>('ltr');
  readonly hideCode = input(false, { transform: booleanAttribute });
  /**
   * The words that tell this preview's controls from every other control of the page, such as "preview 2".
   * The example's name is a poor choice: a demo of the button often holds a button named "Button".
   */
  readonly label = input.required<string>();
  /** Classes for the preview area, merged over its own, such as a height for a tall example. */
  readonly previewClass = input<ClassValue>('');

  protected readonly example = inject(ExampleLoader);
}
