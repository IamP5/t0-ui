import { Component, computed, signal } from '@angular/core';
import {
  TYPESET_FLOWS,
  TYPESET_LEADINGS,
  TYPESET_MEASURES,
  TYPESET_PRESETS,
  TYPESET_SIZES,
  compileTypeset,
  type Typeset,
} from '@t0/theme';
import { DocsCodeBlock } from '../ui/code-block';
import { DocsSegmented, type SegmentedOption } from '../ui/segmented';
import { DocsSelect, type SelectOption } from '../ui/select';

type PresetName = keyof typeof TYPESET_PRESETS;

const LEADING_LABELS: Record<number, string> = { 1.6: 'Tight', 1.75: 'Regular', 1.9: 'Loose' };
const FLOW_LABELS: Record<string, string> = {
  '1em': 'Compact',
  '1.25em': 'Regular',
  '2em': 'Airy',
};
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const sameTypeset = (a: Typeset, b: Typeset) =>
  (Object.keys({ ...a, ...b }) as (keyof Typeset)[]).every((k) => a[k] === b[k]);

@Component({
  selector: 'docs-typeset-page',
  imports: [DocsCodeBlock, DocsSegmented, DocsSelect],
  template: `
    <div class="motion-enter grid gap-8">
      <header class="grid max-w-2xl gap-2">
        <h1 class="text-3xl font-semibold tracking-tight">Typeset</h1>
        <p class="text-muted-foreground">
          A typeset styles rendered markdown and long text inside a
          <code class="font-mono text-sm">.typeset</code>
          container. A preset class sets three fonts and three rhythm values: size, leading and
          flow. Components inside the text keep their own styles.
        </p>
      </header>

      <div class="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <section
          aria-labelledby="typeset-settings"
          class="grid content-start gap-5 self-start lg:sticky lg:top-24"
        >
          <h2 id="typeset-settings" class="sr-only">Settings</h2>
          @for (control of controls(); track control.id) {
            <div class="grid gap-2">
              <span class="text-sm font-medium" [id]="control.id">{{ control.label }}</span>
              <docs-segmented
                [labelledBy]="control.id"
                [options]="control.options"
                [value]="control.value"
                (valueChange)="control.set($event)"
              />
            </div>
          }
          <docs-select
            label="Measure"
            [options]="measures"
            [value]="measure()"
            (valueChange)="setMeasure($event)"
          />
        </section>

        <div class="grid min-w-0 content-start gap-8">
          <section aria-labelledby="sample-heading" class="grid gap-3">
            <h2 id="sample-heading" class="text-lg font-semibold">Sample</h2>
            <div class="rounded-xl border bg-card p-5 text-card-foreground sm:p-8">
              <article class="typeset" [style]="vars()" aria-label="Sample text">
                <h1>Shipping a design system</h1>
                <p>
                  A design system is a set of decisions written down so that nobody has to make them
                  twice. The tokens hold the colors and spacing; the components hold the behavior.
                </p>
                <h2>What goes in the first release</h2>
                <p>
                  Start with the parts every screen needs: buttons, inputs and dialogs. Each one
                  should work with a keyboard, announce itself to a screen reader and follow the
                  theme.
                </p>
                <ul>
                  <li>A theme file with light and dark tokens</li>
                  <li>Ten components with tests</li>
                  <li>A page that shows every state</li>
                </ul>
                <blockquote>
                  <p>Write the rule once, in one place, and let the build enforce it.</p>
                </blockquote>
                <h3>Installing a component</h3>
                <p>Run the add command, then import the component where you use it:</p>
                <pre><code>npx shadcn@latest add button</code></pre>
                <p>
                  The file lands in <code>components/ui/button</code>. From then on it is your code,
                  so change it as you need.
                </p>
              </article>
            </div>
          </section>

          <section aria-labelledby="typeset-css" class="grid gap-3">
            <h2 id="typeset-css" class="text-lg font-semibold">CSS</h2>
            <p class="text-sm text-muted-foreground">
              Add this class next to <code class="font-mono text-xs">typeset.css</code>, then write
              <code class="font-mono text-xs">&lt;article class="typeset typeset-custom"&gt;</code>.
            </p>
            <docs-code-block label="typeset-custom.css" [code]="css()" />
          </section>
        </div>
      </div>
    </div>
  `,
})
export class TypesetPage {
  readonly typeset = signal<Typeset>(TYPESET_PRESETS.docs);

  readonly preset = computed(
    () =>
      (Object.keys(TYPESET_PRESETS) as PresetName[]).find((name) =>
        sameTypeset(TYPESET_PRESETS[name], this.typeset()),
      ) ?? 'custom',
  );
  readonly measure = computed(() => String(this.typeset().measure ?? 'none'));
  readonly vars = computed(() =>
    Object.fromEntries(
      Object.entries(compileTypeset(this.typeset())).map(([k, v]) => [`--${k}`, v]),
    ),
  );
  readonly css = computed(() => {
    const decls = Object.entries(compileTypeset(this.typeset())).map(([k, v]) => `  --${k}: ${v};`);
    return `.typeset-custom {\n${decls.join('\n')}\n}\n`;
  });

  readonly controls = computed(() => {
    const t = this.typeset();
    const option = (value: string, label: string): SegmentedOption => ({ value, label });
    return [
      {
        id: 'typeset-preset',
        label: 'Preset',
        value: this.preset(),
        options: (Object.keys(TYPESET_PRESETS) as PresetName[]).map((n) =>
          option(n, capitalize(n)),
        ),
        set: (v: string) => this.typeset.set(TYPESET_PRESETS[v as PresetName]),
      },
      {
        id: 'typeset-size',
        label: 'Size',
        value: t.size,
        options: TYPESET_SIZES.map((s) => option(s, s === '1em' ? 'Inherit' : s.replace('px', ''))),
        set: (v: string) => this.patch({ size: v as Typeset['size'] }),
      },
      {
        id: 'typeset-leading',
        label: 'Leading',
        value: String(t.leading),
        options: [...TYPESET_LEADINGS]
          .sort((a, b) => a - b)
          .map((l) => option(String(l), LEADING_LABELS[l] ?? String(l))),
        set: (v: string) => this.patch({ leading: Number(v) as Typeset['leading'] }),
      },
      {
        id: 'typeset-flow',
        label: 'Flow',
        value: t.flow,
        options: [...TYPESET_FLOWS]
          .sort((a, b) => parseFloat(a) - parseFloat(b))
          .map((f) => option(f, FLOW_LABELS[f] ?? f)),
        set: (v: string) => this.patch({ flow: v as Typeset['flow'] }),
      },
    ];
  });

  readonly measures: readonly SelectOption[] = [
    { value: 'none', label: 'Full width' },
    ...Object.keys(TYPESET_MEASURES).map((m) => ({ value: m, label: `${m} characters` })),
  ];

  setMeasure(value: string): void {
    const { measure: _, ...rest } = this.typeset();
    this.typeset.set(
      value === 'none'
        ? rest
        : { ...rest, measure: Number(value) as keyof typeof TYPESET_MEASURES },
    );
  }

  private patch(change: Partial<Typeset>): void {
    this.typeset.update((t) => ({ ...t, ...change }));
  }
}
