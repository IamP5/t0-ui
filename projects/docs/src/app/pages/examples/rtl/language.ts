import { computed, inject, signal, type Signal } from '@angular/core';
import { PreviewLanguage } from '../../../docs/preview/language';

export type RtlLanguage = 'ar' | 'he';

/** A component's words in Arabic and Hebrew, as upstream's examples/rtl components hold them. */
export type RtlTranslations<T> = Readonly<Record<RtlLanguage, T>>;

export interface RtlTranslation<T> {
  readonly lang: Signal<RtlLanguage>;
  readonly t: Signal<T>;
}

// Upstream's `context?.language === "he" ? "he" : "ar"`, read from the page's language.
export function injectRtl<T>(translations: RtlTranslations<T>): RtlTranslation<T> {
  const language = inject(PreviewLanguage, { optional: true })?.language ?? signal('ar');
  const lang = computed<RtlLanguage>(() => (language() === 'he' ? 'he' : 'ar'));
  return { lang, t: computed(() => translations[lang()]) };
}

export const formatNumber = (value: number, locale: string, options?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(locale, options).format(value);
