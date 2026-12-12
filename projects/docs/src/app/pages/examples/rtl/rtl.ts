import { Component, inject } from '@angular/core';
import { FieldSeparator } from '@/components/ui/field/field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { PopupLazy } from '@/lib/popup';
import { LANGUAGES, PreviewLanguage } from '../../../docs/preview/language';
import { RtlAppearanceSettings, RtlFieldCheckbox, RtlFieldDemo, RtlFieldHear, RtlFieldSlider } from './forms';
import {
  RtlButtonGroupDemo,
  RtlButtonGroupInputGroup,
  RtlButtonGroupNested,
  RtlButtonGroupPopover,
  RtlInputGroupButton,
  RtlInputGroupDemo,
} from './groups';
import { RtlNotionPromptForm } from './notion-prompt-form';
import { RtlEmptyAvatarGroup, RtlItemDemo, RtlSpinnerBadge, RtlSpinnerEmpty } from './status';

// Upstream's `*:[div]:w-full *:[div]:max-w-full`. Each part here is a host with display: contents,
// so the classes also reach the div each host draws.
const COLUMN = 'flex flex-col gap-6 *:[div]:w-full *:[div]:max-w-full [&>*>div]:w-full [&>*>div]:max-w-full';

// Upstream's app/(app)/examples/rtl/components/index.tsx. Only this subtree is right to left.
@Component({
  selector: 'docs-rtl-example',
  imports: [
    FieldSeparator,
    PopupLazy,
    RtlAppearanceSettings,
    RtlButtonGroupDemo,
    RtlButtonGroupInputGroup,
    RtlButtonGroupNested,
    RtlButtonGroupPopover,
    RtlEmptyAvatarGroup,
    RtlFieldCheckbox,
    RtlFieldDemo,
    RtlFieldHear,
    RtlFieldSlider,
    RtlInputGroupButton,
    RtlInputGroupDemo,
    RtlItemDemo,
    RtlNotionPromptForm,
    RtlSpinnerBadge,
    RtlSpinnerEmpty,
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  providers: [PreviewLanguage],
  host: { class: 'contents' },
  template: `
    <div
      class="relative grid gap-8 p-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-6 2xl:gap-8"
      dir="rtl"
      [attr.data-lang]="language()"
      data-slot="rtl-components"
    >
      <ng-container t0Select [items]="languages" [value]="language()" (valueChange)="setLanguage($event)">
        <button
          t0SelectTrigger
          size="sm"
          dir="ltr"
          data-name="language-selector"
          aria-label="Language"
          class="absolute -top-12 right-52 hidden h-8! w-36 data-[size=sm]:rounded-lg lg:flex"
        >
          <span t0SelectValue></span>
        </button>
        <div t0SelectContent dir="ltr" class="data-open:animate-none data-closed:animate-none">
          <ng-container *t0PopupLazy>
            <div t0SelectGroup>
              @for (option of languages; track option.value) {
                <div t0SelectItem [value]="option.value">{{ option.label }}</div>
              }
            </div>
          </ng-container>
        </div>
      </ng-container>
      <div [class]="column">
        <docs-rtl-field-demo />
      </div>
      <div [class]="column">
        <docs-rtl-empty-avatar-group />
        <docs-rtl-spinner-badge />
        <docs-rtl-button-group-input-group />
        <docs-rtl-field-slider />
        <docs-rtl-input-group-demo />
      </div>
      <div [class]="column">
        <docs-rtl-input-group-button />
        <docs-rtl-item-demo />
        <div t0FieldSeparator class="my-4">{{ language() === 'he' ? 'הגדרות מראה' : 'إعدادات المظهر' }}</div>
        <docs-rtl-appearance-settings />
      </div>
      <div [class]="lastColumn">
        <docs-rtl-notion-prompt-form />
        <docs-rtl-button-group-demo />
        <docs-rtl-field-checkbox />
        <div class="flex justify-between gap-4">
          <docs-rtl-button-group-nested />
          <docs-rtl-button-group-popover />
        </div>
        <docs-rtl-field-hear />
        <docs-rtl-spinner-empty />
      </div>
    </div>
  `,
})
export class RtlExample {
  readonly #preview = inject(PreviewLanguage);

  protected readonly language = this.#preview.language;
  protected readonly languages = LANGUAGES.filter((option) => option.value !== 'en');
  protected readonly column = COLUMN;
  protected readonly lastColumn = `order-first lg:hidden xl:order-last xl:flex ${COLUMN}`;

  protected setLanguage(value: unknown): void {
    if (value === 'ar' || value === 'he') this.#preview.language.set(value);
  }
}
