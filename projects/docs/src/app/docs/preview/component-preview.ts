import { NgComponentOutlet } from '@angular/common';
import { Component, Directive, booleanAttribute, computed, inject, input, resource, type Type } from '@angular/core';
import type { ClassValue } from 'clsx';
import { Button } from '@/components/ui/button/button';
import { lazy, tab } from '../../shell/lazy';
import { ComponentPreviewTabs, type PreviewAlign, type PreviewStyle } from './component-preview-tabs';
import type { Direction } from './language';

// A live example and its source, by its name in the generated examples index. The index loads with
// the first example a page asks for, never with the shell. An example drawn in rhea is the copy of
// the demo that draws the registry's components with their `cn-*` names: scripts/create-preview.ts
// writes it, from every `::preview` whose style is rhea.
@Directive({ selector: '[docsExample]', exportAs: 'docsExample' })
export class ExampleLoader {
  /** A key of `examples` in examples/index.ts, such as `button` or `button-outline`. */
  readonly name = input.required<string>({ alias: 'docsExample' });
  /** The shadcn style the example is drawn in. The registry's own, nova, when null. */
  readonly style = input<PreviewStyle | null>(null, { alias: 'docsExampleStyle' });

  readonly #example = resource({
    params: () => ({ name: this.name(), style: this.style() }),
    loader: ({ params: { name, style } }) =>
      lazy(async () => {
        const example = (await import('../../examples')).findExample(name);
        if (!example) return null;
        const component = style === 'rhea' ? rheaExample(name, (await import('../../create/generated/docs-examples')).rheaExamples) : example.component;
        const [type, code] = await Promise.all([component(), example.source()]);
        return { component: type, code };
      }),
  });

  /** The example once it has loaded. */
  readonly found = computed(() => (this.#example.hasValue() ? (this.#example.value() ?? undefined) : undefined));
  /** True once the index has loaded and holds no example of this name. */
  readonly missing = computed(() => this.#example.hasValue() && this.#example.value() === null);
  /** True when the files of the example did not load. */
  readonly failed = computed(() => this.#example.error() !== undefined);
}

function rheaExample(name: string, copies: Readonly<Record<string, () => Promise<Type<unknown>>>>): () => Promise<Type<unknown>> {
  const copy = copies[name];
  if (!copy) throw new Error(`No copy of the demo ${name} draws in rhea. scripts/create-preview.ts copies the demos of every \`::preview\` with style="rhea".`);
  return copy;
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

/** What a preview draws when its files did not load, after lazy() has reloaded the tab once. */
@Component({
  selector: 'p[docsExampleFailed]',
  imports: [Button],
  host: { role: 'alert', 'aria-label': 'Loading failed', class: 'mt-6 flex items-center gap-3 text-sm text-muted-foreground' },
  template: `
    This preview did not load.
    <button t0Button variant="outline" size="sm" [attr.aria-label]="'Reload ' + name()" (action)="tab.reload()">Reload</button>
  `,
})
export class ExampleFailed {
  /** The example's name, which tells this Reload from the one of the next preview. */
  readonly name = input.required<string>({ alias: 'docsExampleFailed' });
  protected readonly tab = tab;
}

// Upstream's ComponentPreview, for a page that writes its own template: the example in the preview
// frame with its source. A docs page draws the same frame from a `::preview` node, in doc-nodes.ts.
@Component({
  selector: 'docs-component-preview',
  imports: [ComponentPreviewTabs, ExampleFailed, ExampleMissing, NgComponentOutlet],
  hostDirectives: [{ directive: ExampleLoader, inputs: ['docsExample: name', 'docsExampleStyle: styleName'] }],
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
        [styleName]="example.style()"
      >
        <ng-container *ngComponentOutlet="found.component" />
      </div>
    } @else if (example.missing()) {
      <p [docsExampleMissing]="example.name()"></p>
    } @else if (example.failed()) {
      <p [docsExampleFailed]="example.name()"></p>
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
