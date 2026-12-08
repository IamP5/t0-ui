import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';
import { Spinner } from '@/components/ui/spinner/spinner';
import { injectTranslation, type Translations } from '../../docs/preview/language';

type Values = Record<
  | 'query'
  | 'placeholder'
  | 'results'
  | 'searching'
  | 'saving'
  | 'savingChanges'
  | 'textareaLabel'
  | 'textareaPlaceholder'
  | 'characterCount'
  | 'post'
  | 'textareaDescription',
  string
>;

const translations: Translations<Values> = {
  en: {
    dir: 'ltr',
    values: {
      query: 'Query',
      placeholder: 'Search...',
      results: '12 results',
      searching: 'Searching...',
      saving: 'Saving...',
      savingChanges: 'Saving changes...',
      textareaLabel: 'Textarea',
      textareaPlaceholder: 'Write a comment...',
      characterCount: '0/280',
      post: 'Post',
      textareaDescription: 'Footer positioned below the textarea.',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      query: 'استعلام',
      placeholder: 'بحث...',
      results: '١٢ نتيجة',
      searching: 'جاري البحث...',
      saving: 'جاري الحفظ...',
      savingChanges: 'جاري حفظ التغييرات...',
      textareaLabel: 'منطقة النص',
      textareaPlaceholder: 'اكتب تعليقًا...',
      characterCount: '٠/٢٨٠',
      post: 'نشر',
      textareaDescription: 'تذييل موضع أسفل منطقة النص.',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      query: 'שאילתה',
      placeholder: 'חפש...',
      results: '12 תוצאות',
      searching: 'מחפש...',
      saving: 'שומר...',
      savingChanges: 'שומר שינויים...',
      textareaLabel: 'אזור טקסט',
      textareaPlaceholder: 'כתוב תגובה...',
      characterCount: '0/280',
      post: 'פרסם',
      textareaDescription: 'כותרת תחתונה ממוקמת מתחת לאזור הטקסט.',
    },
  },
};

@Component({
  selector: 'docs-input-group-rtl-demo',
  imports: [
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    InputGroupText,
    InputGroupTextarea,
    LucideSearch,
    Spinner,
  ],
  template: `
    <div class="grid w-full max-w-sm gap-6" [attr.dir]="dir()">
      <div t0InputGroup class="max-w-xs">
        <input t0InputGroupInput [attr.aria-label]="t().query" [placeholder]="t().placeholder" />
        <div t0InputGroupAddon>
          <svg lucideSearch />
        </div>
        <div t0InputGroupAddon align="inline-end">{{ t().results }}</div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput [attr.aria-label]="t().searching" [placeholder]="t().searching" />
        <div t0InputGroupAddon align="inline-end">
          <svg t0Spinner />
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput [attr.aria-label]="t().savingChanges" [placeholder]="t().savingChanges" />
        <div t0InputGroupAddon align="inline-end">
          <span t0InputGroupText>{{ t().saving }}</span>
          <svg t0Spinner />
        </div>
      </div>
      <div t0FieldGroup class="max-w-sm">
        <div t0Field>
          <label t0FieldLabel>{{ t().textareaLabel }}</label>
          <div t0InputGroup>
            <textarea t0InputGroupTextarea [placeholder]="t().textareaPlaceholder"></textarea>
            <div t0InputGroupAddon align="block-end">
              <span t0InputGroupText>{{ t().characterCount }}</span>
              <button t0InputGroupButton variant="default" size="sm" class="ms-auto">{{ t().post }}</button>
            </div>
          </div>
          <p t0FieldDescription>{{ t().textareaDescription }}</p>
        </div>
      </div>
    </div>
  `,
})
export class InputGroupRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}
