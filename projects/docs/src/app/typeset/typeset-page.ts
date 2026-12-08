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
import { NgTemplateOutlet } from '@angular/common';
import { Card, CardContent, CardFooter } from '@/components/ui/card/card';
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import { FieldGroup, FieldSeparator } from '@/components/ui/field/field';
import { PopupLazy } from '@/lib/popup';
import { injectIsMobile } from '@/lib/use-mobile';
import { PlainCode } from '../docs/code/plain-code';
import { TypesetPicker, type PickerIcon, type PickerOption } from './typeset-picker';

type PresetName = keyof typeof TYPESET_PRESETS;

interface Control {
  readonly label: string;
  readonly icon: PickerIcon;
  readonly value: string;
  readonly options: readonly PickerOption[];
  readonly set: (value: string) => void;
  /** Upstream hides the measure below 28rem, where the viewport is narrower than any measure. */
  readonly hiddenWhenNarrow?: boolean;
}

const LEADING_LABELS: Record<number, string> = { 1.6: 'Tight', 1.75: 'Regular', 1.9: 'Loose' };
const FLOW_LABELS: Record<string, string> = {
  '1em': 'Compact',
  '1.25em': 'Regular',
  '2em': 'Airy',
};
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Upstream's customizer icons: hugeicons' ArrowHorizontal, TextSmallcaps and ParagraphSpacing,
// and the LineHeight icon customizer.tsx draws itself.
const ICONS = {
  measure: ['M2.5 12h19', 'M18 8.5l3.5 3.5-3.5 3.5', 'M6 8.5L2.5 12 6 15.5'],
  size: ['M3 7V5h10v2', 'M8 5v14', 'M6 19h4', 'M14 11v-1h7v1', 'M17.5 10v9', 'M16 19h3'],
  leading: [
    'M4.5 3.5H19.5',
    'M4.5 20.5H19.5',
    'M17 17L14.8905 11.4741C13.9109 8.90801 13.4211 7.625 12.625 7.625C11.8289 7.625 11.3391 8.90801 10.3595 11.4741L8.25 17',
    'M9.5 13H15.75',
  ],
  flow: ['M4.5 3.5H19.5', 'M4.5 20.5H19.5', 'M12 7.5v9', 'M9 10l3-2.5 3 2.5', 'M9 14l3 2.5 3-2.5'],
} satisfies Record<string, PickerIcon>;

const sameTypeset = (a: Typeset, b: Typeset) =>
  (Object.keys({ ...a, ...b }) as (keyof Typeset)[]).every((k) => a[k] === b[k]);

// Upstream's app/(app)/(typeset)/typeset/page.tsx: the customizer card, the preview and the docs
// panel side by side under the site header. [data-slot=designer] makes the site layout one
// screen tall and hides the footer.
@Component({
  selector: 'docs-typeset-page',
  imports: [
    Card,
    CardContent,
    CardFooter,
    Drawer,
    DrawerBackdrop,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
    FieldGroup,
    FieldSeparator,
    NgTemplateOutlet,
    PlainCode,
    PopupLazy,
    TypesetPicker,
  ],
  host: {
    class:
      'relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden section-soft [--customizer-width:--spacing(48)] [--gap:--spacing(4)] md:[--gap:--spacing(6)] 2xl:[--customizer-width:--spacing(56)]',
  },
  template: `
    <h1 class="sr-only">Typeset</h1>
    <div
      data-slot="designer"
      class="flex min-h-0 flex-1 flex-col items-start gap-(--gap) p-(--gap) pt-[calc(var(--gap)*0.25)] md:flex-row-reverse"
    >
      <div class="hidden w-88 flex-col items-start gap-3 xl:flex 2xl:w-104">
        <section
          aria-labelledby="typeset-css"
          class="isolate flex max-h-[calc(100vh-16rem)] w-full flex-col overflow-hidden rounded-2xl bg-background ring-1 ring-foreground/10"
        >
          <div class="flex items-center justify-between gap-2 border-b px-4 py-3">
            <h2 id="typeset-css" class="flex h-8 items-center text-sm font-medium">CSS</h2>
          </div>
          <div class="min-h-0 flex-1 scroll-fade scrollbar-none overflow-y-auto p-4 md:p-6">
            <ng-container [ngTemplateOutlet]="docs" />
          </div>
        </section>
      </div>

      <section
        aria-labelledby="sample-heading"
        class="relative isolate flex size-full min-h-0 flex-1 overflow-hidden rounded-2xl bg-background ring-1 ring-foreground/10"
      >
        <h2 id="sample-heading" class="sr-only">Sample</h2>
        <div class="size-full overflow-y-auto" tabindex="0" aria-labelledby="sample-heading">
          <div class="flex min-h-full justify-center px-6 pt-8 pb-24 md:pt-24 md:pb-32">
            <article class="typeset w-full" [style]="vars()" aria-label="Sample text">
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
              <pre><code>npx shadcn&#64;latest add button</code></pre>
              <p>
                The file lands in <code>components/ui/button</code>. From then on it is your code,
                so change it as you need.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section
        t0Card
        size="sm"
        aria-labelledby="typeset-settings"
        class="dark isolate z-10 max-h-full min-h-0 w-full self-start rounded-2xl bg-card/90 backdrop-blur-xl md:w-(--customizer-width)"
      >
        <h2 id="typeset-settings" class="sr-only">Settings</h2>
        <div
          t0CardContent
          class="no-scrollbar min-h-0 flex-1 overflow-x-auto overflow-y-hidden max-md:px-0 md:overflow-y-auto xl:pb-(--card-spacing)"
        >
          <div
            t0FieldGroup
            class="flex-row gap-2.5 py-px **:data-[slot=field-separator]:-mx-4 **:data-[slot=field-separator]:w-auto max-md:px-3 md:flex-col md:gap-3.25"
          >
            @for (control of controls(); track control.label; let i = $index) {
              @if (i === 1 || i === 2) {
                <div t0FieldSeparator class="hidden md:block"></div>
              }
              <docs-typeset-picker
                [class]="control.hiddenWhenNarrow ? 'max-[28rem]:hidden' : ''"
                [label]="control.label"
                [icon]="control.icon"
                [options]="control.options"
                [value]="control.value"
                (valueChange)="control.set($event)"
              />
            }
            <div aria-hidden="true" class="w-0.5 shrink-0 md:hidden"></div>
          </div>
        </div>
        <div t0CardFooter class="flex min-w-0 flex-row-reverse gap-2 border-t md:flex-col xl:hidden">
          <!-- In place, the drawer would inherit the card's dark scheme. -->
          <ng-container
            t0Drawer
            [container]="drawerLayer"
            [side]="isMobile() ? 'bottom' : 'right'"
            [showSwipeHandle]="isMobile()"
          >
            <button
              t0DrawerTrigger
              variant="outline"
              class="min-w-0 flex-1 touch-manipulation bg-transparent px-2 py-0 text-sm transition-none select-none hover:bg-muted md:w-full md:flex-none pointer-coarse:h-10"
            >
              Get Code
            </button>
            <div t0DrawerBackdrop></div>
            <div t0DrawerContent class="data-[swipe-axis=y]:max-h-[85svh]">
              <ng-container *t0PopupLazy>
                <div t0DrawerHeader>
                  <h2 t0DrawerTitle>CSS</h2>
                  <p t0DrawerDescription>The typeset class for the values you picked.</p>
                </div>
                <div class="min-h-0 flex-1 overflow-y-auto p-4">
                  <ng-container [ngTemplateOutlet]="docs" />
                </div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </section>
    </div>
    <div #drawerLayer class="contents"></div>

    <ng-template #docs>
      <div class="flex flex-col gap-6">
        <p class="text-sm leading-relaxed text-muted-foreground">
          A typeset styles rendered markdown and long text inside a
          <code class="font-mono">.typeset</code> container. A preset class sets three fonts and
          three rhythm values: size, leading and flow. Components inside the text keep their own
          styles.
        </p>
        <div class="flex flex-col gap-2.5">
          <p class="text-sm leading-relaxed text-muted-foreground">
            Add this class next to <code class="font-mono">typeset.css</code>, then write
            <code class="font-mono">&lt;article class="typeset typeset-custom"&gt;</code>.
          </p>
          <!-- The block scrolls, so it takes focus from the keyboard. Upstream's block shows the browser's ring; here it goes on the figure, which would cut it on the block. -->
          <docs-plain-code
            label="typeset-custom.css"
            [code]="css()"
            class="[&_figure]:has-[pre:focus-visible]:[outline:auto_1px]"
          />
        </div>
      </div>
    </ng-template>
  `,
})
export class TypesetPage {
  readonly typeset = signal<Typeset>(TYPESET_PRESETS.docs);
  protected readonly isMobile = injectIsMobile();

  readonly preset = computed(
    () =>
      (Object.keys(TYPESET_PRESETS) as PresetName[]).find((name) =>
        sameTypeset(TYPESET_PRESETS[name], this.typeset()),
      ) ?? 'custom',
  );
  readonly vars = computed(() =>
    Object.fromEntries(
      Object.entries(compileTypeset(this.typeset())).map(([k, v]) => [`--${k}`, v]),
    ),
  );
  readonly css = computed(() => {
    const decls = Object.entries(compileTypeset(this.typeset())).map(([k, v]) => `  --${k}: ${v};`);
    return `.typeset-custom {\n${decls.join('\n')}\n}\n`;
  });

  // Upstream's order: the measure, then the fonts (here the preset, which sets all three), then
  // the rhythm. A separator follows the measure and the preset.
  readonly controls = computed((): readonly Control[] => {
    const t = this.typeset();
    const option = (value: string, label: string): PickerOption => ({ value, label });
    const presets = (Object.keys(TYPESET_PRESETS) as PresetName[]).map((n) => option(n, capitalize(n)));
    return [
      {
        label: 'Measure',
        icon: ICONS.measure,
        hiddenWhenNarrow: true,
        value: String(t.measure ?? 'none'),
        options: [
          option('none', 'Full width'),
          ...Object.keys(TYPESET_MEASURES).map((m) => option(m, `${m} characters`)),
        ],
        set: (v) => this.setMeasure(v),
      },
      {
        label: 'Preset',
        icon: 'text',
        value: this.preset(),
        options: this.preset() === 'custom' ? [...presets, option('custom', 'Custom')] : presets,
        set: (v) => {
          if (v in TYPESET_PRESETS) this.typeset.set(TYPESET_PRESETS[v as PresetName]);
        },
      },
      {
        label: 'Size',
        icon: ICONS.size,
        value: t.size,
        options: TYPESET_SIZES.map((s) => option(s, s === '1em' ? 'Inherit' : s)),
        set: (v) => this.patch({ size: v as Typeset['size'] }),
      },
      {
        label: 'Leading',
        icon: ICONS.leading,
        value: String(t.leading),
        options: [...TYPESET_LEADINGS]
          .sort((a, b) => a - b)
          .map((l) => option(String(l), `${LEADING_LABELS[l] ?? l} (${l})`)),
        set: (v) => this.patch({ leading: Number(v) as Typeset['leading'] }),
      },
      {
        label: 'Flow',
        icon: ICONS.flow,
        value: t.flow,
        options: [...TYPESET_FLOWS]
          .sort((a, b) => parseFloat(a) - parseFloat(b))
          .map((f) => option(f, `${FLOW_LABELS[f] ?? f} (${f})`)),
        set: (v) => this.patch({ flow: v as Typeset['flow'] }),
      },
    ];
  });

  private setMeasure(value: string): void {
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
