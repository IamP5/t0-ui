import { Location, NgComponentOutlet } from '@angular/common';
import { Component, booleanAttribute, computed, inject, input, linkedSignal, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { clsx, type ClassValue } from 'clsx';
import { Button } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { CodeFigure } from '../code/code-figure';
import type { HighlightedCode } from '../content/types';
import { STYLE_NEW_YORK_V4, readStyleNewYorkV4 } from '../../pages/style-new-york-v4';
import { STYLE_RHEA, readStyleRhea } from '../../pages/style-rhea';
import { styleLayer } from '../../pages/style-layer';
import { lazy } from '../../shell/lazy';
import { picturePath } from '../../pages/blocks/blocks';
import { LANGUAGES, PreviewLanguage, type Direction } from './language';
import { namesTheme } from './names-theme';

const STYLE_CLASS: Readonly<Record<PreviewStyle, string>> = { rhea: STYLE_RHEA, 'new-york-v4': STYLE_NEW_YORK_V4 };

export type PreviewAlign = 'center' | 'start' | 'end';
/** A style of shadcn's other than nova that a frame can draw its example in. */
export type PreviewStyle = 'rhea' | 'new-york-v4';

// Upstream's ComponentPreviewTabs: the frame around a live example, with its code under it. The
// code opens cut to three lines behind View Code, and shows whole once the reader asks. A
// right-to-left frame adds a bar with a language selector, and the example follows the choice
// through PreviewLanguage. `styleName="rhea"` is upstream's `styleName="base-rhea"`: the example, a copy
// that draws the components with their `cn-*` names (ExampleLoader), is drawn under rhea's stylesheet,
// which pages/style-rhea.ts loads. The code strip stays in the site's style.
@Component({
  selector: 'div[docsComponentPreviewTabs]',
  imports: [Button, CodeFigure, NgComponentOutlet, RouterLink],
  providers: [PreviewLanguage],
  host: { 'data-slot': 'component-preview', 'data-not-typeset': '', '[class]': 'classes()' },
  template: `
    @if (direction() === 'rtl') {
      <div data-slot="preview-language" class="flex h-16 items-center border-b px-4">
        @if (languageBar(); as bar) {
          <ng-container *ngComponentOutlet="bar; inputs: { label: label() }" />
        }
      </div>
    }
    @if (picture(); as name) {
      <!-- Upstream's block preview: below md its stored picture of the block, cropped to the frame, and no block. -->
      <img
        [src]="pictureSrc(name, 'light')"
        [alt]="name"
        width="1440"
        height="900"
        loading="lazy"
        decoding="async"
        class="absolute top-0 left-0 z-20 h-full w-[1600px] max-w-none bg-background object-cover object-left-top md:hidden dark:hidden md:dark:hidden"
      />
      <img
        [src]="pictureSrc(name, 'dark')"
        [alt]="name"
        width="1440"
        height="900"
        loading="lazy"
        decoding="async"
        class="absolute top-0 left-0 z-20 hidden h-full w-[1600px] max-w-none bg-background object-cover object-left-top md:hidden dark:block md:dark:hidden"
      />
    }
    <div
      data-slot="preview"
      [class]="slotClasses()"
      [style.visibility]="styleLoading() ? 'hidden' : null"
      [attr.dir]="previewDir()"
      [attr.data-lang]="previewDir() === 'rtl' ? language() : null"
    >
      <div [attr.data-align]="align()" [attr.data-chromeless]="chromeless()" [class]="previewClasses()">
        <ng-content />
      </div>
    </div>
    @if (code(); as code) {
      <!-- Upstream finds the copy button by a data-slot of its own. Here it is the one button a figure holds. -->
      <div
        data-slot="code"
        [attr.data-mobile-code-visible]="expanded()"
        class="relative overflow-hidden [&_figure>button]:right-4 [&_figure>button]:hidden data-[mobile-code-visible=true]:[&_figure>button]:flex [&_[data-rehype-pretty-code-figure]]:m-0! [&_[data-rehype-pretty-code-figure]]:rounded-t-none [&_[data-rehype-pretty-code-figure]]:border-t [&_pre]:max-h-72"
      >
        @if (expanded()) {
          @if (direction() === 'rtl') {
            <div class="relative z-10 no-scrollbar overflow-x-auto border-t bg-code p-6 font-mono text-sm text-muted-foreground">
              <pre>{{ rtlNote }}</pre>
              <span>// See the <a routerLink="/docs/rtl" class="underline underline-offset-4">RTL guide</a> for more information.</span>
            </div>
          }
          <figure [docsCodeFigure]="code" [label]="label()" lineNumbers></figure>
        } @else {
          <div class="relative">
            <figure [docsCodeFigure]="code" [label]="label()" lineNumbers [maxLines]="3"></figure>
            <div class="absolute inset-0 flex items-center justify-center pb-4">
              <div class="absolute inset-0 bg-linear-to-t from-code via-code/60 to-transparent"></div>
              <!-- Upstream's button is the new-york one, a step larger than the sm size of this registry. -->
              <button
                t0Button
                size="sm"
                variant="outline"
                class="relative z-10 h-8 gap-1.5 rounded-lg bg-background px-3 text-sm text-foreground shadow-none hover:bg-muted dark:bg-background dark:text-foreground dark:hover:bg-muted"
                [attr.aria-label]="'View Code of ' + label()"
                (action)="expanded.set(true)"
              >
                View Code
              </button>
            </div>
          </div>
        }
      </div>
    }
    @if (themeClasses(); as themes) {
      <ng-container *ngComponentOutlet="themes" />
    }
  `,
})
export class ComponentPreviewTabs {
  readonly align = input<PreviewAlign>('center');
  /** Drops the height and the padding, for an example that fills the frame. */
  readonly chromeless = input(false, { transform: booleanAttribute });
  /** The source of the example. With none, the frame has no code strip. */
  readonly code = input<HighlightedCode | null>(null);
  /** `rtl` draws the language bar, and the preview takes the direction of the chosen language. */
  readonly direction = input<Direction>('ltr');
  /** The words that tell this frame's controls from the others of the page, such as "button demo". */
  readonly label = input('example');
  readonly previewClass = input<ClassValue>('');
  /** A block's stored picture under `images/blocks/`, which the frame shows in place of the example below `md`. */
  readonly picture = input<string | null>(null);
  /** The shadcn style the example is drawn in. The registry's own, nova, when null. */
  readonly styleName = input<PreviewStyle | null>(null);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // The selector and its popups load with the first right-to-left frame, so no other page pays for them.
  readonly #languageBar = resource({
    params: () => this.direction() === 'rtl',
    loader: async ({ params: rtl }) => (rtl ? (await lazy(() => import('./language-bar'))).PreviewLanguageBar : null),
  });
  protected readonly languageBar = computed(() => (this.#languageBar.hasValue() ? this.#languageBar.value() : null));
  // The theme rules load with the first frame that names a theme, so no other page pays for them.
  readonly #themeClasses = resource({
    params: () => namesTheme(clsx(this.previewClass())),
    loader: async ({ params: themed }) => (themed ? (await lazy(() => import('./theme-classes'))).ThemeClasses : null),
  });
  protected readonly themeClasses = computed(() => (this.#themeClasses.hasValue() ? this.#themeClasses.value() : null));
  readonly #location = inject(Location);
  protected pictureSrc(name: string, scheme: 'light' | 'dark'): string {
    return this.#location.prepareExternalUrl(picturePath(name, scheme));
  }
  protected readonly slotClasses = computed(() => clsx(this.styleName() && STYLE_CLASS[this.styleName()!], this.picture() && 'max-md:hidden') || null);
  // The rules of the style load with the first frame that names it, and the example is hidden until they are in.
  readonly #rheaLoading = styleLayer(STYLE_RHEA, readStyleRhea, () => this.styleName() === 'rhea');
  readonly #newYorkV4Loading = styleLayer(STYLE_NEW_YORK_V4, readStyleNewYorkV4, () => this.styleName() === 'new-york-v4');
  protected readonly styleLoading = computed(() => this.#rheaLoading() || this.#newYorkV4Loading());
  protected readonly language = inject(PreviewLanguage).language;
  protected readonly previewDir = computed(() => (this.direction() === 'rtl' ? LANGUAGES.find(({ value }) => value === this.language())!.dir : 'ltr'));
  protected readonly rtlNote = `// You will notice this example uses dir and data-lang attributes.
// This is because this site is not RTL by default.
// In your application, you won't need these.`;
  protected readonly expanded = linkedSignal({ source: this.code, computation: () => false });
  protected readonly classes = computed(() => override('group relative mt-4 mb-12 flex flex-col overflow-hidden rounded-2xl border', this.userClass()));
  // The example's host element stands between the frame and the example's own root, so it draws no box.
  protected readonly previewClasses = computed(() =>
    override(
      'relative flex h-72 w-full justify-center p-10 *:contents data-[align=center]:items-center data-[align=end]:items-start data-[align=start]:items-start data-[chromeless=true]:h-auto data-[chromeless=true]:p-0 sm:data-[align=end]:items-end',
      this.previewClass(),
    ),
  );
}
