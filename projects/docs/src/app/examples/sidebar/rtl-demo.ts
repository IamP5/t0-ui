import { Component, computed } from '@angular/core';
import {
  LucideBadgeCheck,
  LucideBell,
  LucideBookOpen,
  LucideBot,
  LucideChartPie,
  LucideChevronRight,
  LucideChevronsUpDown,
  LucideCreditCard,
  LucideDynamicIcon,
  LucideEllipsis,
  LucideFolder,
  LucideForward,
  LucideFrame,
  LucideGalleryVerticalEnd,
  LucideLogOut,
  LucideMap,
  LucideSettings2,
  LucideSparkles,
  LucideSquareTerminal,
  LucideTrash,
} from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  sidebarMenuActionClasses,
  sidebarMenuActionHoverClasses,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';
import { injectTranslation, type Translations } from '../../docs/preview/language';

// shadcn's words, with two changes an agent needs: Playground's "Settings" item is "Presets", so it
// does not share a name with the Settings group, and each project's action is named for its project,
// where shadcn names all three "More".
const en = {
  navigation: 'Main navigation',
  teamName: 'Acme Inc',
  teamPlan: 'Enterprise',
  platform: 'Platform',
  projects: 'Projects',
  viewProject: 'View Project',
  shareProject: 'Share Project',
  deleteProject: 'Delete Project',
  more: 'More',
  designOptions: 'Design options',
  salesOptions: 'Sales options',
  travelOptions: 'Travel options',
  upgradeToPro: 'Upgrade to Pro',
  account: 'Account',
  billing: 'Billing',
  notifications: 'Notifications',
  logOut: 'Log out',
  playground: 'Playground',
  history: 'History',
  starred: 'Starred',
  presets: 'Presets',
  models: 'Models',
  genesis: 'Genesis',
  explorer: 'Explorer',
  quantum: 'Quantum',
  documentation: 'Documentation',
  introduction: 'Introduction',
  getStarted: 'Get Started',
  tutorials: 'Tutorials',
  changelog: 'Changelog',
  settings: 'Settings',
  general: 'General',
  team: 'Team',
  limits: 'Limits',
  designEngineering: 'Design Engineering',
  salesMarketing: 'Sales & Marketing',
  travel: 'Travel',
};

const translations: Translations<Readonly<Record<keyof typeof en, string>>> = {
  en: { dir: 'ltr', values: en },
  ar: {
    dir: 'rtl',
    values: {
      navigation: 'التنقل الرئيسي',
      teamName: 'شركة أكمي',
      teamPlan: 'المؤسسة',
      platform: 'المنصة',
      projects: 'المشاريع',
      viewProject: 'عرض المشروع',
      shareProject: 'مشاركة المشروع',
      deleteProject: 'حذف المشروع',
      more: 'المزيد',
      designOptions: 'خيارات التصميم',
      salesOptions: 'خيارات المبيعات',
      travelOptions: 'خيارات السفر',
      upgradeToPro: 'ترقية إلى Pro',
      account: 'الحساب',
      billing: 'الفوترة',
      notifications: 'الإشعارات',
      logOut: 'تسجيل الخروج',
      playground: 'ملعب',
      history: 'السجل',
      starred: 'المميز',
      presets: 'القوالب',
      models: 'النماذج',
      genesis: 'جينيسيس',
      explorer: 'إكسبلورر',
      quantum: 'كوانتوم',
      documentation: 'التوثيق',
      introduction: 'مقدمة',
      getStarted: 'ابدأ',
      tutorials: 'الدروس',
      changelog: 'سجل التغييرات',
      settings: 'الإعدادات',
      general: 'عام',
      team: 'الفريق',
      limits: 'الحدود',
      designEngineering: 'هندسة التصميم',
      salesMarketing: 'المبيعات والتسويق',
      travel: 'السفر',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      navigation: 'ניווט ראשי',
      teamName: 'אקמי בע״מ',
      teamPlan: 'ארגוני',
      platform: 'פלטפורמה',
      projects: 'פרויקטים',
      viewProject: 'הצג פרויקט',
      shareProject: 'שתף פרויקט',
      deleteProject: 'מחק פרויקט',
      more: 'עוד',
      designOptions: 'אפשרויות עיצוב',
      salesOptions: 'אפשרויות מכירות',
      travelOptions: 'אפשרויות נסיעות',
      upgradeToPro: 'שדרג ל-Pro',
      account: 'חשבון',
      billing: 'חיוב',
      notifications: 'התראות',
      logOut: 'התנתק',
      playground: 'מגרש משחקים',
      history: 'היסטוריה',
      starred: 'מועדפים',
      presets: 'תבניות',
      models: 'מודלים',
      genesis: "ג'נסיס",
      explorer: 'אקספלורר',
      quantum: 'קוונטום',
      documentation: 'תיעוד',
      introduction: 'מבוא',
      getStarted: 'התחל',
      tutorials: 'מדריכים',
      changelog: 'יומן שינויים',
      settings: 'הגדרות',
      general: 'כללי',
      team: 'צוות',
      limits: 'מגבלות',
      designEngineering: 'הנדסת עיצוב',
      salesMarketing: 'מכירות ושיווק',
      travel: 'נסיעות',
    },
  },
};

@Component({
  selector: 'docs-sidebar-rtl-demo',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideBadgeCheck,
    LucideBell,
    LucideChevronRight,
    LucideChevronsUpDown,
    LucideCreditCard,
    LucideDynamicIcon,
    LucideEllipsis,
    LucideFolder,
    LucideForward,
    LucideGalleryVerticalEnd,
    LucideLogOut,
    LucideSparkles,
    LucideTrash,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarRail,
    SidebarTrigger,
  ],
  template: `
    <!-- The transform makes this box the frame of the fixed sidebar, so it stays inside the page. -->
    <div class="relative aspect-[4/2.5] w-full overflow-hidden [transform:translateZ(0)]" [attr.dir]="dir()">
      <div t0SidebarProvider #app="t0SidebarProvider" class="h-full min-h-0">
        <aside
          t0Sidebar
          collapsible="icon"
          variant="floating"
          containerClass="h-full"
          [side]="dir() === 'rtl' ? 'right' : 'left'"
          [attr.aria-label]="t().navigation"
        >
          <div t0SidebarHeader>
            <ul t0SidebarMenu>
              <li t0SidebarMenuItem>
                <a t0SidebarMenuButton size="lg" href="#">
                  <div
                    class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
                  >
                    <svg lucideGalleryVerticalEnd class="size-4" />
                  </div>
                  <div class="flex flex-col gap-0.5 leading-none">
                    <span class="font-medium">{{ t().teamName }}</span>
                    <span>{{ t().teamPlan }}</span>
                  </div>
                </a>
              </li>
            </ul>
          </div>
          <div t0SidebarContent>
            <div t0SidebarGroup>
              <div t0SidebarGroupLabel>{{ t().platform }}</div>
              <ul t0SidebarMenu>
                @for (item of navMain(); track item.icon) {
                  <li t0SidebarMenuItem>
                    <div t0Collapsible [defaultOpen]="item.isActive" class="group/collapsible">
                      <button t0CollapsibleTrigger data-sidebar="menu-button" data-size="default" [class]="menuButton()">
                        <svg [lucideIcon]="item.icon" />
                        <span>{{ item.title }}</span>
                        <svg
                          lucideChevronRight
                          class="ms-auto transition-transform duration-motion-moderate group-data-open/collapsible:rotate-90 rtl:rotate-180 rtl:group-data-open/collapsible:rotate-90"
                        />
                      </button>
                      <div t0CollapsiblePanel>
                        <ul t0SidebarMenuSub>
                          @for (title of item.items; track $index) {
                            <li t0SidebarMenuSubItem>
                              <a t0SidebarMenuSubButton href="#"><span>{{ title }}</span></a>
                            </li>
                          }
                        </ul>
                      </div>
                    </div>
                  </li>
                }
              </ul>
            </div>
            <div t0SidebarGroup class="group-data-[collapsible=icon]:hidden">
              <div t0SidebarGroupLabel>{{ t().projects }}</div>
              <ul t0SidebarMenu>
                @for (project of projects(); track project.icon) {
                  <li t0SidebarMenuItem>
                    <a t0SidebarMenuButton href="#">
                      <svg [lucideIcon]="project.icon" />
                      <span>{{ project.name }}</span>
                    </a>
                    <ng-container t0Menu>
                      <button t0MenuTrigger data-sidebar="menu-action" [class]="menuAction">
                        <svg lucideEllipsis />
                        <span class="sr-only">{{ project.options }}</span>
                      </button>
                      <div
                        t0MenuContent
                        class="w-48 rounded-lg"
                        [side]="app.state().isMobile ? 'bottom' : 'inline-end'"
                        [align]="app.state().isMobile ? 'end' : 'start'"
                      >
                        <ng-container *t0PopupLazy>
                          <div t0MenuGroup>
                            <div t0MenuItem value="view">
                              <svg lucideFolder class="text-muted-foreground" />
                              <span>{{ t().viewProject }}</span>
                            </div>
                            <div t0MenuItem value="share">
                              <svg lucideForward class="text-muted-foreground" />
                              <span>{{ t().shareProject }}</span>
                            </div>
                          </div>
                          <div t0MenuSeparator></div>
                          <div t0MenuGroup>
                            <div t0MenuItem value="delete">
                              <svg lucideTrash class="text-muted-foreground" />
                              <span>{{ t().deleteProject }}</span>
                            </div>
                          </div>
                        </ng-container>
                      </div>
                    </ng-container>
                  </li>
                }
                <li t0SidebarMenuItem>
                  <button t0SidebarMenuButton class="text-sidebar-foreground/70">
                    <svg lucideEllipsis class="text-sidebar-foreground/70" />
                    <span>{{ t().more }}</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div t0SidebarFooter>
            <ul t0SidebarMenu>
              <li t0SidebarMenuItem>
                <ng-container t0Menu>
                  <button
                    t0MenuTrigger
                    data-sidebar="menu-button"
                    data-size="lg"
                    [class]="[menuButton({ size: 'lg' }), 'data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground']"
                  >
                    <span t0Avatar class="rounded-lg">
                      <img t0AvatarImage src="https://github.com/shadcn.png" alt="shadcn" />
                      <span t0AvatarFallback class="rounded-lg">CN</span>
                    </span>
                    <div class="grid flex-1 text-start text-sm leading-tight">
                      <span class="truncate font-medium">shadcn</span>
                      <span class="truncate text-xs">m&#64;example.com</span>
                    </div>
                    <svg lucideChevronsUpDown class="ms-auto size-4" />
                  </button>
                  <div
                    t0MenuContent
                    class="min-w-56 rounded-lg"
                    align="end"
                    [side]="app.state().isMobile ? 'bottom' : 'inline-end'"
                    [sideOffset]="4"
                  >
                    <ng-container *t0PopupLazy>
                      <div t0MenuGroup>
                        <div t0MenuGroupLabel class="p-0 font-normal">
                          <div class="flex items-center gap-2 px-1 py-1.5 text-start text-sm">
                            <span t0Avatar>
                              <img t0AvatarImage src="https://github.com/shadcn.png" alt="shadcn" />
                              <span t0AvatarFallback class="rounded-lg">CN</span>
                            </span>
                            <div class="grid flex-1 text-start text-sm leading-tight">
                              <span class="truncate font-medium">shadcn</span>
                              <span class="truncate text-xs">m&#64;example.com</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuGroup>
                        <div t0MenuItem value="upgrade"><svg lucideSparkles /> {{ t().upgradeToPro }}</div>
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuGroup>
                        <div t0MenuItem value="account"><svg lucideBadgeCheck /> {{ t().account }}</div>
                        <div t0MenuItem value="billing"><svg lucideCreditCard /> {{ t().billing }}</div>
                        <div t0MenuItem value="notifications"><svg lucideBell /> {{ t().notifications }}</div>
                      </div>
                      <div t0MenuSeparator></div>
                      <div t0MenuGroup>
                        <div t0MenuItem value="log-out"><svg lucideLogOut /> {{ t().logOut }}</div>
                      </div>
                    </ng-container>
                  </div>
                </ng-container>
              </li>
            </ul>
          </div>
          <button t0SidebarRail></button>
        </aside>
        <main t0SidebarInset>
          <header
            class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-motion-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"
          >
            <div class="flex items-center gap-2 px-4">
              <button t0SidebarTrigger class="-ml-1"></button>
            </div>
          </header>
        </main>
      </div>
    </div>
  `,
})
export class SidebarRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly menuButton = sidebarMenuButtonVariants;
  protected readonly menuAction = [sidebarMenuActionClasses, sidebarMenuActionHoverClasses];

  protected readonly navMain = computed(() => {
    const t = this.t();
    return [
      { title: t.playground, icon: LucideSquareTerminal, isActive: true, items: [t.history, t.starred, t.presets] },
      { title: t.models, icon: LucideBot, isActive: false, items: [t.genesis, t.explorer, t.quantum] },
      {
        title: t.documentation,
        icon: LucideBookOpen,
        isActive: false,
        items: [t.introduction, t.getStarted, t.tutorials, t.changelog],
      },
      { title: t.settings, icon: LucideSettings2, isActive: false, items: [t.general, t.team, t.billing, t.limits] },
    ];
  });

  protected readonly projects = computed(() => {
    const t = this.t();
    return [
      { name: t.designEngineering, icon: LucideFrame, options: t.designOptions },
      { name: t.salesMarketing, icon: LucideChartPie, options: t.salesOptions },
      { name: t.travel, icon: LucideMap, options: t.travelOptions },
    ];
  });
}
