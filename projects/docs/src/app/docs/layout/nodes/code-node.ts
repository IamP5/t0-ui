import { Component, computed, input, resource } from '@angular/core';
import type { CodeNode } from '../../content/types';

// Plain code with no highlighting and no copy button.
@Component({
  selector: 'docs-code-node',
  host: { class: 'contents' },
  template: `
    <figure class="not-typeset my-6 overflow-hidden rounded-lg border bg-muted/40">
      @if (node().title; as title) {
        <figcaption class="border-b px-4 py-2 font-mono text-xs text-muted-foreground">{{ title }}</figcaption>
      }
      <pre class="overflow-x-auto p-4 font-mono text-sm leading-relaxed"><code>{{ code() }}</code></pre>
    </figure>
  `,
})
export class CodeNodeView {
  readonly node = input.required<CodeNode>();

  readonly #registry = resource({
    params: () => {
      const source = this.node().source;
      return source.kind === 'registry' ? source.name : undefined;
    },
    loader: async ({ params }) => {
      const { findExample } = await import('../../../examples');
      return (await findExample(params)?.source()) ?? `// The registry has no item named ${params}.`;
    },
  });

  protected readonly code = computed(() => {
    const source = this.node().source;
    if (source.kind === 'inline') return source.code;
    return this.#registry.hasValue() ? this.#registry.value() : '';
  });
}
