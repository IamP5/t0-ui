import { Component } from '@angular/core';
import { LucideChevronDown, LucideDot } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  home: string;
  components: string;
  documentation: string;
  themes: string;
  github: string;
  breadcrumb: string;
}> = {
  en: {
    dir: 'ltr',
    values: { home: 'Home', components: 'Components', documentation: 'Documentation', themes: 'Themes', github: 'GitHub', breadcrumb: 'Breadcrumb' },
  },
  ar: {
    dir: 'rtl',
    values: { home: 'الرئيسية', components: 'المكونات', documentation: 'التوثيق', themes: 'السمات', github: 'جيت هاب', breadcrumb: 'مسار التنقل' },
  },
  he: {
    dir: 'rtl',
    values: { home: 'בית', components: 'רכיבים', documentation: 'תיעוד', themes: 'ערכות נושא', github: 'גיטהאב', breadcrumb: 'פירורי לחם' },
  },
};

@Component({
  selector: 'docs-breadcrumb-rtl-demo',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    LucideChevronDown,
    LucideDot,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <nav t0Breadcrumb [attr.dir]="dir()">
      <ol t0BreadcrumbList>
        <li t0BreadcrumbItem>
          <a t0BreadcrumbLink href="/">{{ t().home }}</a>
        </li>
        <li t0BreadcrumbSeparator><svg lucideDot /></li>
        <li t0BreadcrumbItem>
          <ng-container t0Menu>
            <button t0MenuTrigger class="flex items-center gap-1">
              {{ t().components }}
              <svg lucideChevronDown data-icon="inline-end" class="size-3.5" />
            </button>
            <div
              t0MenuContent
              [align]="dir() === 'rtl' ? 'end' : 'start'"
              [attr.data-lang]="dir() === 'rtl' ? language() : null"
            >
              <ng-container *t0PopupLazy>
                <div t0MenuGroup>
                  <div t0MenuItem value="documentation">{{ t().documentation }}</div>
                  <div t0MenuItem value="themes">{{ t().themes }}</div>
                  <div t0MenuItem value="github">{{ t().github }}</div>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </li>
        <li t0BreadcrumbSeparator><svg lucideDot /></li>
        <li t0BreadcrumbItem>
          <span t0BreadcrumbPage>{{ t().breadcrumb }}</span>
        </li>
      </ol>
    </nav>
  `,
})
export class BreadcrumbRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
}
