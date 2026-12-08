import { Component, computed } from '@angular/core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  sections: string;
  overview: string;
  analytics: string;
  reports: string;
  settings: string;
  overviewDesc: string;
  overviewContent: string;
  analyticsDesc: string;
  analyticsContent: string;
  reportsDesc: string;
  reportsContent: string;
  settingsDesc: string;
  settingsContent: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      sections: 'Project sections',
      overview: 'Overview',
      analytics: 'Analytics',
      reports: 'Reports',
      settings: 'Settings',
      overviewDesc: 'View your key metrics and recent project activity. Track progress across all your active projects.',
      overviewContent: 'You have 12 active projects and 3 pending tasks.',
      analyticsDesc: 'Track performance and user engagement metrics. Monitor trends and identify growth opportunities.',
      analyticsContent: 'Page views are up 25% compared to last month.',
      reportsDesc: 'Generate and download your detailed reports. Export data in multiple formats for analysis.',
      reportsContent: 'You have 5 reports ready and available to export.',
      settingsDesc: 'Manage your account preferences and options. Customize your experience to fit your needs.',
      settingsContent: 'Configure notifications, security, and themes.',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      sections: 'أقسام المشروع',
      overview: 'نظرة عامة',
      analytics: 'التحليلات',
      reports: 'التقارير',
      settings: 'الإعدادات',
      overviewDesc: 'عرض مقاييسك الرئيسية وأنشطة المشروع الأخيرة. تتبع التقدم عبر جميع مشاريعك النشطة.',
      overviewContent: 'لديك ١٢ مشروعًا نشطًا و٣ مهام معلقة.',
      analyticsDesc: 'تتبع مقاييس الأداء ومشاركة المستخدمين. راقب الاتجاهات وحدد فرص النمو.',
      analyticsContent: 'زادت مشاهدات الصفحة بنسبة ٢٥٪ مقارنة بالشهر الماضي.',
      reportsDesc: 'إنشاء وتنزيل تقاريرك التفصيلية. تصدير البيانات بتنسيقات متعددة للتحليل.',
      reportsContent: 'لديك ٥ تقارير جاهزة ومتاحة للتصدير.',
      settingsDesc: 'إدارة تفضيلات حسابك وخياراته. تخصيص تجربتك لتناسب احتياجاتك.',
      settingsContent: 'تكوين الإشعارات والأمان والسمات.',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      sections: 'חלקי הפרויקט',
      overview: 'סקירה כללית',
      analytics: 'אנליטיקה',
      reports: 'דוחות',
      settings: 'הגדרות',
      overviewDesc: 'הצג את המדדים העיקריים שלך ופעילות הפרויקט האחרונה. עקוב אחר התקדמות בכל הפרויקטים הפעילים שלך.',
      overviewContent: 'יש לך 12 פרויקטים פעילים ו-3 משימות ממתינות.',
      analyticsDesc: 'עקוב אחר ביצועים ומדדי מעורבות משתמשים. עקוב אחר מגמות וזהה הזדמנויות צמיחה.',
      analyticsContent: 'צפיות בדף עלו ב-25% בהשוואה לחודש שעבר.',
      reportsDesc: 'צור והורד את הדוחות המפורטים שלך. ייצא נתונים בפורמטים מרובים לניתוח.',
      reportsContent: 'יש לך 5 דוחות מוכנים וזמינים לייצוא.',
      settingsDesc: 'נהל את העדפות החשבון והאפשרויות שלך. התאם אישית את החוויה שלך כך שתתאים לצרכים שלך.',
      settingsContent: 'הגדר התראות, אבטחה וערכות נושא.',
    },
  },
};

@Component({
  selector: 'docs-tabs-rtl-demo',
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div t0Tabs defaultValue="overview" class="w-full max-w-sm" [attr.dir]="dir()">
      <div t0TabsList [attr.aria-label]="t().sections">
        @for (tab of tabs(); track tab.value) {
          <button t0TabsTab [value]="tab.value">{{ tab.title }}</button>
        }
      </div>
      @for (tab of tabs(); track tab.value) {
        <div t0TabsPanel [value]="tab.value">
          <div t0Card>
            <div t0CardHeader>
              <div t0CardTitle>{{ tab.title }}</div>
              <div t0CardDescription>{{ tab.description }}</div>
            </div>
            <div t0CardContent class="text-sm text-muted-foreground">{{ tab.content }}</div>
          </div>
        </div>
      }
    </div>
  `,
})
export class TabsRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;

  protected readonly tabs = computed(() => {
    const t = this.t();
    return [
      { value: 'overview', title: t.overview, description: t.overviewDesc, content: t.overviewContent },
      { value: 'analytics', title: t.analytics, description: t.analyticsDesc, content: t.analyticsContent },
      { value: 'reports', title: t.reports, description: t.reportsDesc, content: t.reportsContent },
      { value: 'settings', title: t.settings, description: t.settingsDesc, content: t.settingsContent },
    ];
  });
}
