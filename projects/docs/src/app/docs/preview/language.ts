import { Injectable, computed, inject, signal, type Signal } from '@angular/core';

// The contract between the preview frame and a right-to-left demo, after upstream's
// components/language-selector.tsx. The frame owns the chosen language. A demo holds its own words
// for each language, reads the choice with `injectTranslation`, and sets `dir` on its own root.

export type Language = 'en' | 'ar' | 'he';
export type Direction = 'ltr' | 'rtl';

/** The words of a demo in every language the frame offers. */
export type Translations<T extends Readonly<Record<string, string>> = Readonly<Record<string, string>>> = Readonly<
  Record<Language, { readonly dir: Direction; readonly locale?: string; readonly values: T }>
>;

/** The languages in the order the selector lists them. */
export const LANGUAGES: readonly { readonly value: Language; readonly label: string; readonly dir: Direction }[] = [
  { value: 'en', label: 'English', dir: 'ltr' },
  { value: 'ar', label: 'Arabic (العربية)', dir: 'rtl' },
  { value: 'he', label: 'Hebrew (עברית)', dir: 'rtl' },
];

export const DEFAULT_LANGUAGE: Language = 'ar';

/** The language of one preview frame. The frame provides it, and its selector writes it. */
@Injectable()
export class PreviewLanguage {
  readonly language = signal<Language>(DEFAULT_LANGUAGE);
}

export interface Translation<T> {
  readonly language: Signal<Language>;
  readonly dir: Signal<Direction>;
  readonly locale: Signal<string>;
  /** The demo's words in the chosen language. */
  readonly t: Signal<T>;
}

/** A demo's words in the language of the frame around it, and in Arabic when no frame is. Call it where `inject` works. */
export function injectTranslation<T extends Readonly<Record<string, string>>>(translations: Translations<T>): Translation<T> {
  const language = inject(PreviewLanguage, { optional: true })?.language ?? signal(DEFAULT_LANGUAGE);
  return {
    language,
    dir: computed(() => translations[language()].dir),
    locale: computed(() => translations[language()].locale ?? language()),
    t: computed(() => translations[language()].values),
  };
}
