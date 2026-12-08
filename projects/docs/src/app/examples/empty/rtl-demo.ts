import { Component } from '@angular/core';
import { LucideArrowUpRight, LucideFolderCode } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  title: string;
  description: string;
  createProject: string;
  importProject: string;
  learnMore: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      title: 'No Projects Yet',
      description: "You haven't created any projects yet. Get started by creating your first project.",
      createProject: 'Create Project',
      importProject: 'Import Project',
      learnMore: 'Learn More',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      title: 'لا توجد مشاريع بعد',
      description: 'لم تقم بإنشاء أي مشاريع بعد. ابدأ بإنشاء مشروعك الأول.',
      createProject: 'إنشاء مشروع',
      importProject: 'استيراد مشروع',
      learnMore: 'تعرف على المزيد',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      title: 'אין פרויקטים עדיין',
      description: 'עדיין לא יצרת פרויקטים. התחל על ידי יצירת הפרויקט הראשון שלך.',
      createProject: 'צור פרויקט',
      importProject: 'ייבא פרויקט',
      learnMore: 'למד עוד',
    },
  },
};

// Upstream draws tabler's IconFolderCode. t0-ui draws lucide only, so this is lucide's glyph of the same name.
@Component({
  selector: 'docs-empty-rtl-demo',
  imports: [
    Button,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucideArrowUpRight,
    LucideFolderCode,
  ],
  template: `
    <div t0Empty [attr.dir]="dir()">
      <div t0EmptyHeader>
        <div t0EmptyMedia variant="icon">
          <svg lucideFolderCode />
        </div>
        <div t0EmptyTitle>{{ t().title }}</div>
        <div t0EmptyDescription>{{ t().description }}</div>
      </div>
      <div t0EmptyContent class="flex-row justify-center gap-2">
        <button t0Button>{{ t().createProject }}</button>
        <button t0Button variant="outline">{{ t().importProject }}</button>
      </div>
      <a t0Button variant="link" size="sm" href="#" class="text-muted-foreground">
        {{ t().learnMore }}
        <svg lucideArrowUpRight class="rtl:rotate-270" data-icon="inline-end" />
      </a>
    </div>
  `,
})
export class EmptyRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}
