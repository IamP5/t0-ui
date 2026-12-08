import { Component, computed } from '@angular/core';
import { LucideCircleCheck, LucideCircleDashed, LucideCircleExclamationPoint } from '@lucide/angular';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu/navigation-menu';
import { injectTranslation, type Translations } from '../../docs/preview/language';

type Words = {
  main: string;
  gettingStarted: string;
  introduction: string;
  introductionDesc: string;
  installation: string;
  installationDesc: string;
  typography: string;
  typographyDesc: string;
  components: string;
  alertDialog: string;
  alertDialogDesc: string;
  hoverCard: string;
  hoverCardDesc: string;
  progress: string;
  progressDesc: string;
  scrollArea: string;
  scrollAreaDesc: string;
  tabs: string;
  tabsDesc: string;
  tooltip: string;
  tooltipDesc: string;
  withIcon: string;
  backlog: string;
  toDo: string;
  done: string;
  docs: string;
};

const translations: Translations<Words> = {
  en: {
    dir: 'ltr',
    values: {
      main: 'Main',
      gettingStarted: 'Getting started',
      introduction: 'Introduction',
      introductionDesc: 'Re-usable components built with Tailwind CSS.',
      installation: 'Installation',
      installationDesc: 'How to install dependencies and structure your app.',
      typography: 'Typography',
      typographyDesc: 'Styles for headings, paragraphs, lists...etc',
      components: 'Components',
      alertDialog: 'Alert Dialog',
      alertDialogDesc: 'A modal dialog that interrupts the user with important content and expects a response.',
      hoverCard: 'Hover Card',
      hoverCardDesc: 'For sighted users to preview content available behind a link.',
      progress: 'Progress',
      progressDesc: 'Displays an indicator showing the completion progress of a task, typically displayed as a progress bar.',
      scrollArea: 'Scroll-area',
      scrollAreaDesc: 'Visually or semantically separates content.',
      tabs: 'Tabs',
      tabsDesc: 'A set of layered sections of content—known as tab panels—that are displayed one at a time.',
      tooltip: 'Tooltip',
      tooltipDesc:
        'A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it.',
      withIcon: 'With Icon',
      backlog: 'Backlog',
      toDo: 'To Do',
      done: 'Done',
      docs: 'Docs',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      main: 'الرئيسية',
      gettingStarted: 'البدء',
      introduction: 'مقدمة',
      introductionDesc: 'مكونات قابلة لإعادة الاستخدام مبنية باستخدام Tailwind CSS.',
      installation: 'التثبيت',
      installationDesc: 'كيفية تثبيت التبعيات وتنظيم تطبيقك.',
      typography: 'الطباعة',
      typographyDesc: 'أنماط للعناوين والفقرات والقوائم...إلخ',
      components: 'المكونات',
      alertDialog: 'حوار التنبيه',
      alertDialogDesc: 'حوار نافذة يقطع المستخدم بمحتوى مهم ويتوقع استجابة.',
      hoverCard: 'بطاقة التحويم',
      hoverCardDesc: 'للمستخدمين المبصرين لمعاينة المحتوى المتاح خلف الرابط.',
      progress: 'التقدم',
      progressDesc: 'يعرض مؤشرًا يوضح تقدم إتمام المهمة، عادةً يتم عرضه كشريط تقدم.',
      scrollArea: 'منطقة التمرير',
      scrollAreaDesc: 'يفصل المحتوى بصريًا أو دلاليًا.',
      tabs: 'التبويبات',
      tabsDesc: 'مجموعة من أقسام المحتوى المتعددة الطبقات—المعروفة بألواح التبويب—التي يتم عرضها واحدة في كل مرة.',
      tooltip: 'تلميح',
      tooltipDesc:
        'نافذة منبثقة تعرض معلومات متعلقة بعنصر عندما يتلقى العنصر التركيز على لوحة المفاتيح أو عند تحويم الماوس فوقه.',
      withIcon: 'مع أيقونة',
      backlog: 'قائمة الانتظار',
      toDo: 'المهام',
      done: 'منجز',
      docs: 'الوثائق',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      main: 'ראשי',
      gettingStarted: 'התחלה',
      introduction: 'הקדמה',
      introductionDesc: 'רכיבים לשימוש חוזר שנבנו עם Tailwind CSS.',
      installation: 'התקנה',
      installationDesc: 'כיצד להתקין תלויות ולבנות את האפליקציה שלך.',
      typography: 'טיפוגרפיה',
      typographyDesc: "סגנונות לכותרות, פסקאות, רשימות...וכו'",
      components: 'רכיבים',
      alertDialog: 'דיאלוג התראה',
      alertDialogDesc: 'דיאלוג מודאלי שמפריע למשתמש עם תוכן חשוב ומצפה לתגובה.',
      hoverCard: 'כרטיס ריחוף',
      hoverCardDesc: 'למשתמשים רואים כדי להציג תצוגה מקדימה של תוכן זמין מאחורי קישור.',
      progress: 'התקדמות',
      progressDesc: 'מציג אינדיקטור המציג את התקדמות ההשלמה של משימה, בדרך כלל מוצג כסרגל התקדמות.',
      scrollArea: 'אזור גלילה',
      scrollAreaDesc: 'מפריד תוכן חזותית או סמנטית.',
      tabs: 'כרטיסיות',
      tabsDesc: 'קבוצה של חלקי תוכן מרובדים—המכונים לוחות כרטיסיות—המוצגים אחד בכל פעם.',
      tooltip: 'טולטיפ',
      tooltipDesc: 'חלון קופץ המציג מידע הקשור לאלמנט כאשר האלמנט מקבל מיקוד מקלדת או כאשר העכבר מרחף מעליו.',
      withIcon: 'עם אייקון',
      backlog: 'רשימת המתנה',
      toDo: 'לעשות',
      done: 'הושלם',
      docs: 'תיעוד',
    },
  },
};

type Link = { readonly title: keyof Words; readonly description: keyof Words; readonly href: string };

const GETTING_STARTED: readonly Link[] = [
  { title: 'introduction', description: 'introductionDesc', href: '/docs' },
  { title: 'installation', description: 'installationDesc', href: '/docs/installation' },
  { title: 'typography', description: 'typographyDesc', href: '/docs/components/typography' },
];

const COMPONENTS: readonly Link[] = [
  { title: 'alertDialog', description: 'alertDialogDesc', href: '/docs/components/alert-dialog' },
  { title: 'hoverCard', description: 'hoverCardDesc', href: '/docs/components/hover-card' },
  { title: 'progress', description: 'progressDesc', href: '/docs/components/progress' },
  { title: 'scrollArea', description: 'scrollAreaDesc', href: '/docs/components/scroll-area' },
  { title: 'tabs', description: 'tabsDesc', href: '/docs/components/tabs' },
  { title: 'tooltip', description: 'tooltipDesc', href: '/docs/components/tooltip' },
];

@Component({
  selector: 'docs-navigation-menu-rtl-demo',
  imports: [
    LucideCircleCheck,
    LucideCircleDashed,
    LucideCircleExclamationPoint,
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
  ],
  template: `
    <nav t0NavigationMenu [attr.aria-label]="t().main" [attr.dir]="dir()" [align]="dir() === 'rtl' ? 'end' : 'start'">
      <ul t0NavigationMenuList>
        <li t0NavigationMenuItem>
          <button t0NavigationMenuTrigger>{{ t().gettingStarted }}</button>
          <div t0NavigationMenuContent [attr.dir]="dir()" [attr.data-lang]="lang()">
            <ul class="w-96">
              @for (link of gettingStarted; track link.title) {
                <li>
                  <a t0NavigationMenuLink [href]="link.href">
                    <div class="flex flex-col gap-1 text-sm">
                      <div class="leading-none font-medium">{{ t()[link.title] }}</div>
                      <div class="line-clamp-2 text-muted-foreground">{{ t()[link.description] }}</div>
                    </div>
                  </a>
                </li>
              }
            </ul>
          </div>
        </li>
        <li t0NavigationMenuItem class="hidden md:flex">
          <button t0NavigationMenuTrigger>{{ t().components }}</button>
          <div t0NavigationMenuContent [attr.dir]="dir()" [attr.data-lang]="lang()">
            <ul class="grid w-[400px] gap-2 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
              @for (link of components; track link.title) {
                <li>
                  <a t0NavigationMenuLink [href]="link.href">
                    <div class="flex flex-col gap-1 text-sm">
                      <div class="leading-none font-medium">{{ t()[link.title] }}</div>
                      <div class="line-clamp-2 text-muted-foreground">{{ t()[link.description] }}</div>
                    </div>
                  </a>
                </li>
              }
            </ul>
          </div>
        </li>
        <li t0NavigationMenuItem>
          <button t0NavigationMenuTrigger>{{ t().withIcon }}</button>
          <div t0NavigationMenuContent [attr.dir]="dir()" [attr.data-lang]="lang()">
            <ul class="grid w-[200px]">
              <li>
                <a t0NavigationMenuLink href="#" class="flex-row items-center gap-2">
                  <svg lucideCircleExclamationPoint />
                  {{ t().backlog }}
                </a>
                <a t0NavigationMenuLink href="#" class="flex-row items-center gap-2">
                  <svg lucideCircleDashed />
                  {{ t().toDo }}
                </a>
                <a t0NavigationMenuLink href="#" class="flex-row items-center gap-2">
                  <svg lucideCircleCheck />
                  {{ t().done }}
                </a>
              </li>
            </ul>
          </div>
        </li>
        <li t0NavigationMenuItem>
          <a t0NavigationMenuLink href="/docs" [class]="triggerStyle" [attr.data-lang]="lang()">{{ t().docs }}</a>
        </li>
      </ul>
    </nav>
  `,
})
export class NavigationMenuRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly lang = computed(() => (this.dir() === 'rtl' ? this.#translation.language() : null));
  protected readonly triggerStyle = navigationMenuTriggerStyle();
  protected readonly gettingStarted = GETTING_STARTED;
  protected readonly components = COMPONENTS;
}
