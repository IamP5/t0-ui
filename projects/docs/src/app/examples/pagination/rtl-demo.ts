import { Component, computed } from '@angular/core';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination/pagination';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ previous: string; next: string }> = {
  en: { dir: 'ltr', values: { previous: 'Previous', next: 'Next' } },
  ar: { dir: 'rtl', values: { previous: 'السابق', next: 'التالي' } },
  he: { dir: 'rtl', values: { previous: 'הקודם', next: 'הבא' } },
};

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

@Component({
  selector: 'docs-pagination-rtl-demo',
  imports: [Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious],
  template: `
    <nav t0Pagination [attr.dir]="dir()">
      <ul t0PaginationContent>
        <li t0PaginationItem>
          <a t0PaginationPrevious href="#" [text]="t().previous"></a>
        </li>
        @for (page of pages(); track $index) {
          <li t0PaginationItem>
            <a t0PaginationLink href="#" [isActive]="$index === 1">{{ page }}</a>
          </li>
        }
        <li t0PaginationItem>
          <span t0PaginationEllipsis></span>
        </li>
        <li t0PaginationItem>
          <a t0PaginationNext href="#" [text]="t().next"></a>
        </li>
      </ul>
    </nav>
  `,
})
export class PaginationRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  // Arabic writes the page numbers in Arabic-Indic digits, as upstream's demo does.
  protected readonly pages = computed(() =>
    [1, 2, 3].map((page) => (this.#translation.language() === 'ar' ? ARABIC_DIGITS[page] : String(page))),
  );
}
