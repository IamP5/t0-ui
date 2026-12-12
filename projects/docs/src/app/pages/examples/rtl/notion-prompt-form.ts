import { cn } from '@/lib/utils';
import { Component, computed, input, signal } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Badge } from '@/components/ui/badge/badge';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command/command';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@/components/ui/input-group/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Switch } from '@/components/ui/switch/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { PopupLazy } from '@/lib/popup';
import { SiteIcon } from '../../../site/icons';
import { inputGroupButtonClasses } from './groups';
import {
  tablerApps,
  tablerArrowUp,
  tablerAt,
  tablerBook,
  tablerCircleDashedPlus,
  tablerPaperclip,
  tablerPlus,
  tablerWorld,
  tablerX,
} from './icons';
import { injectRtl } from './language';

const text = {
  ar: {
    prompt: 'الأمر',
    placeholder: 'اسأل، ابحث، أو أنشئ أي شيء...',
    addContext: 'أضف سياق',
    mentionTooltip: 'اذكر شخصًا أو صفحة أو تاريخًا',
    searchPages: 'البحث في الصفحات...',
    noPagesFound: 'لم يتم العثور على صفحات',
    pages: 'الصفحات',
    users: 'المستخدمون',
    attachFile: 'إرفاق ملف',
    selectModel: 'اختر نموذج الذكاء الاصطناعي',
    selectAgentMode: 'اختر وضع الوكيل',
    webSearch: 'البحث على الويب',
    appsIntegrations: 'التطبيقات والتكاملات',
    allSourcesAccess: 'جميع المصادر التي يمكنني الوصول إليها',
    findKnowledge: 'ابحث أو استخدم المعرفة في...',
    noKnowledgeFound: 'لم يتم العثور على معرفة',
    helpCenter: 'مركز المساعدة',
    connectApps: 'ربط التطبيقات',
    searchSourcesNote: 'سنبحث فقط في المصادر المحددة هنا.',
    send: 'إرسال',
    allSources: 'جميع المصادر',
    auto: 'تلقائي',
    agentMode: 'وضع الوكيل',
    planMode: 'وضع التخطيط',
    beta: 'تجريبي',
    workspace: 'مساحة العمل',
    meetingNotes: 'ملاحظات الاجتماع',
    projectDashboard: 'لوحة المشروع',
    ideasBrainstorming: 'أفكار وعصف ذهني',
    calendarEvents: 'التقويم والأحداث',
    documentation: 'التوثيق',
    goalsObjectives: 'الأهداف والغايات',
    budgetPlanning: 'تخطيط الميزانية',
    teamDirectory: 'دليل الفريق',
    technicalSpecs: 'المواصفات التقنية',
    analyticsReport: 'تقرير التحليلات',
  },
  he: {
    prompt: 'פקודה',
    placeholder: 'שאל, חפש, או צור משהו...',
    addContext: 'הוסף הקשר',
    mentionTooltip: 'הזכר אדם, עמוד או תאריך',
    searchPages: 'חפש עמודים...',
    noPagesFound: 'לא נמצאו עמודים',
    pages: 'עמודים',
    users: 'משתמשים',
    attachFile: 'צרף קובץ',
    selectModel: 'בחר מודל AI',
    selectAgentMode: 'בחר מצב סוכן',
    webSearch: 'חיפוש באינטרנט',
    appsIntegrations: 'אפליקציות ואינטגרציות',
    allSourcesAccess: 'כל המקורות שיש לי גישה אליהם',
    findKnowledge: 'מצא או השתמש בידע ב...',
    noKnowledgeFound: 'לא נמצא ידע',
    helpCenter: 'מרכז עזרה',
    connectApps: 'חבר אפליקציות',
    searchSourcesNote: 'נחפש רק במקורות שנבחרו כאן.',
    send: 'שלח',
    allSources: 'כל המקורות',
    auto: 'אוטומטי',
    agentMode: 'מצב סוכן',
    planMode: 'מצב תכנון',
    beta: 'בטא',
    workspace: 'סביבת עבודה',
    meetingNotes: 'הערות פגישה',
    projectDashboard: 'לוח מחוונים לפרויקט',
    ideasBrainstorming: 'רעיונות וסיעור מוחות',
    calendarEvents: 'יומן ואירועים',
    documentation: 'תיעוד',
    goalsObjectives: 'מטרות ויעדים',
    budgetPlanning: 'תכנון תקציב',
    teamDirectory: 'ספריית צוות',
    technicalSpecs: 'מפרט טכני',
    analyticsReport: 'דוח אנליטיקה',
  },
};

interface Mentionable {
  readonly type: 'page' | 'user';
  readonly title: string;
  readonly image: string;
  readonly workspace?: string;
}

interface Model {
  readonly name: string;
  readonly badge?: string;
}

// Upstream's MentionableIcon: a page's emoji, or a user's avatar.
@Component({
  selector: 'docs-rtl-mentionable-icon',
  imports: [Avatar, AvatarFallback, AvatarImage],
  host: { class: 'contents' },
  template: `
    @if (item().type === 'page') {
      <span class="flex size-4 items-center justify-center">{{ item().image }}</span>
    } @else {
      <span t0Avatar class="size-4">
        <img t0AvatarImage [src]="item().image" [alt]="item().title" />
        <span t0AvatarFallback>{{ item().title[0] }}</span>
      </span>
    }
  `,
})
export class RtlMentionableIcon {
  readonly item = input.required<Mentionable>();
}

// Upstream's examples/rtl/components/notion-prompt-form.tsx. Upstream gives the mention popover and
// the model menu no trigger, so they never open there; here their buttons open them.
@Component({
  selector: 'docs-rtl-notion-prompt-form',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Badge,
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    Field,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupTextarea,
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuSeparator,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
    RtlMentionableIcon,
    SiteIcon,
    Switch,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  host: { class: 'contents' },
  template: `
    <div dir="rtl">
      <form (submit)="$event.preventDefault()">
        <div t0Field>
          <label t0FieldLabel for="rtl-notion-prompt" class="sr-only">{{ t().prompt }}</label>
          <div t0InputGroup>
            <textarea t0InputGroupTextarea id="rtl-notion-prompt" [placeholder]="t().placeholder"></textarea>
            <div t0InputGroupAddon align="block-start">
              <ng-container t0Popover [open]="mentionOpen()" (openChange)="mentionOpen.set($event)">
                <ng-container t0Tooltip>
                  <button
                    t0PopoverTrigger
                    t0TooltipTrigger
                    [class]="hasMentions() ? mentionIconClasses : mentionClasses"
                    [attr.aria-label]="t().addContext"
                  >
                    <svg [siteIcon]="icons.at"></svg>
                    @if (!hasMentions()) {
                      {{ t().addContext }}
                    }
                  </button>
                  <div t0TooltipContent>{{ t().mentionTooltip }}</div>
                </ng-container>
                <div t0PopoverContent class="p-0" align="start" dir="rtl">
                  <ng-container *t0PopupLazy>
                    <div t0Command>
                      <div t0CommandInput [placeholder]="t().searchPages"></div>
                      <div t0CommandList>
                        <div t0CommandEmpty>{{ t().noPagesFound }}</div>
                        @for (group of grouped(); track group.type) {
                          <div t0CommandGroup [heading]="group.type === 'page' ? t().pages : t().users">
                            @for (item of group.items; track item.title) {
                              <div t0CommandItem [value]="item.title" (select)="addMention(item.title)">
                                <docs-rtl-mentionable-icon [item]="item" />
                                {{ item.title }}
                              </div>
                            }
                          </div>
                        }
                      </div>
                    </div>
                  </ng-container>
                </div>
              </ng-container>
              <div class="-m-1.5 no-scrollbar flex gap-1 overflow-y-auto p-1.5">
                @for (item of mentionedItems(); track item.title) {
                  <button
                    t0InputGroupButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    class="rounded-full pr-2!"
                    (action)="removeMention(item.title)"
                  >
                    <docs-rtl-mentionable-icon [item]="item" />
                    {{ item.title }}
                    <svg [siteIcon]="icons.x"></svg>
                  </button>
                }
              </div>
            </div>
            <div t0InputGroupAddon align="block-end" class="gap-1">
              <ng-container t0Tooltip>
                <button t0InputGroupButton t0TooltipTrigger type="button" size="icon-sm" class="rounded-full" [attr.aria-label]="t().attachFile">
                  <svg [siteIcon]="icons.paperclip"></svg>
                </button>
                <div t0TooltipContent>{{ t().attachFile }}</div>
              </ng-container>
              <ng-container t0Menu>
                <ng-container t0Tooltip>
                  <button t0MenuTrigger t0TooltipTrigger [class]="smClasses">{{ selectedModel().name }}</button>
                  <div t0TooltipContent>{{ t().selectModel }}</div>
                </ng-container>
                <div t0MenuContent side="top" align="start" class="w-48" dir="rtl">
                  <ng-container *t0PopupLazy>
                    <div t0MenuGroup class="w-48">
                      <div t0MenuGroupLabel class="text-xs text-muted-foreground">{{ t().selectAgentMode }}</div>
                      @for (model of models(); track model.name) {
                        <div
                          t0MenuCheckboxItem
                          [value]="model.name"
                          [checked]="model.name === selectedModel().name"
                          (checkedChange)="$event && selectedIndex.set($index)"
                          class="pr-2 *:[span:first-child]:right-auto *:[span:first-child]:left-2"
                        >
                          {{ model.name }}
                          @if (model.badge) {
                            <span
                              t0Badge
                              variant="secondary"
                              class="h-5 rounded-sm bg-blue-100 px-1 text-xs text-blue-800 dark:bg-blue-900 dark:text-blue-100"
                              >{{ model.badge }}</span
                            >
                          }
                        </div>
                      }
                    </div>
                  </ng-container>
                </div>
              </ng-container>
              <ng-container t0Menu>
                <button t0MenuTrigger [class]="smClasses"><svg [siteIcon]="icons.world"></svg> {{ t().allSources }}</button>
                <div t0MenuContent side="top" align="end" class="w-72" dir="rtl">
                  <ng-container *t0PopupLazy>
                    <div t0MenuGroup>
                      <label t0MenuItem value="web-search" [closeOnSelect]="false" for="rtl-web-search">
                        <svg [siteIcon]="icons.world"></svg> {{ t().webSearch }}
                        <button t0Switch id="rtl-web-search" class="ms-auto" defaultChecked size="sm"></button>
                      </label>
                    </div>
                    <div t0MenuSeparator></div>
                    <div t0MenuGroup>
                      <label t0MenuItem value="apps" [closeOnSelect]="false" for="rtl-apps">
                        <svg [siteIcon]="icons.apps"></svg> {{ t().appsIntegrations }}
                        <button t0Switch id="rtl-apps" class="ms-auto" defaultChecked size="sm"></button>
                      </label>
                      <div t0MenuItem value="all-sources"><svg [siteIcon]="icons.circleDashedPlus"></svg> {{ t().allSourcesAccess }}</div>
                      <ng-container t0MenuSub>
                        <div t0MenuSubTrigger>
                          <span t0Avatar class="size-4">
                            <img t0AvatarImage src="https://github.com/shadcn.png" alt="shadcn" />
                            <span t0AvatarFallback>CN</span>
                          </span>
                          shadcn
                        </div>
                        <div t0MenuSubContent class="w-72 rounded-lg p-0" dir="rtl" side="left">
                          <div t0Command>
                            <div t0CommandInput [placeholder]="t().findKnowledge"></div>
                            <div t0CommandList>
                              <div t0CommandEmpty>{{ t().noKnowledgeFound }}</div>
                              <div t0CommandGroup>
                                @for (user of users(); track user.title) {
                                  <div t0CommandItem [value]="user.title">
                                    <span t0Avatar class="size-4">
                                      <img t0AvatarImage [src]="user.image" [alt]="user.title" />
                                      <span t0AvatarFallback>{{ user.title[0] }}</span>
                                    </span>
                                    {{ user.title }}
                                    <span class="text-muted-foreground">- {{ user.workspace }}</span>
                                  </div>
                                }
                              </div>
                            </div>
                          </div>
                        </div>
                      </ng-container>
                      <div t0MenuItem value="help"><svg [siteIcon]="icons.book"></svg> {{ t().helpCenter }}</div>
                    </div>
                    <div t0MenuSeparator></div>
                    <div t0MenuGroup>
                      <div t0MenuItem value="connect"><svg [siteIcon]="icons.plus"></svg> {{ t().connectApps }}</div>
                      <div t0MenuGroupLabel class="text-xs text-muted-foreground">{{ t().searchSourcesNote }}</div>
                    </div>
                  </ng-container>
                </div>
              </ng-container>
              <button t0InputGroupButton type="button" [attr.aria-label]="t().send" class="ms-auto rounded-full" variant="default" size="icon-sm">
                <svg [siteIcon]="icons.arrowUp"></svg>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  `,
})
export class RtlNotionPromptForm {
  protected readonly t = injectRtl(text).t;
  protected readonly icons = {
    at: tablerAt,
    x: tablerX,
    paperclip: tablerPaperclip,
    world: tablerWorld,
    apps: tablerApps,
    circleDashedPlus: tablerCircleDashedPlus,
    book: tablerBook,
    plus: tablerPlus,
    arrowUp: tablerArrowUp,
  };
  protected readonly mentionClasses = inputGroupButtonClasses('outline', 'sm', cn('rounded-full transition-transform'));
  protected readonly mentionIconClasses = inputGroupButtonClasses('outline', 'icon-sm', cn('rounded-full transition-transform'));
  protected readonly smClasses = inputGroupButtonClasses('ghost', 'sm', 'rounded-full');

  protected readonly mentionable = computed<readonly Mentionable[]>(() => {
    const t = this.t();
    return [
      { type: 'page', title: t.meetingNotes, image: '📝' },
      { type: 'page', title: t.projectDashboard, image: '📊' },
      { type: 'page', title: t.ideasBrainstorming, image: '💡' },
      { type: 'page', title: t.calendarEvents, image: '📅' },
      { type: 'page', title: t.documentation, image: '📚' },
      { type: 'page', title: t.goalsObjectives, image: '🎯' },
      { type: 'page', title: t.budgetPlanning, image: '💰' },
      { type: 'page', title: t.teamDirectory, image: '👥' },
      { type: 'page', title: t.technicalSpecs, image: '🔧' },
      { type: 'page', title: t.analyticsReport, image: '📈' },
      { type: 'user', title: 'shadcn', image: 'https://github.com/shadcn.png', workspace: t.workspace },
      { type: 'user', title: 'maxleiter', image: 'https://github.com/maxleiter.png', workspace: t.workspace },
      { type: 'user', title: 'evilrabbit', image: 'https://github.com/evilrabbit.png', workspace: t.workspace },
    ];
  });
  protected readonly users = computed(() => this.mentionable().filter((item) => item.type === 'user'));
  protected readonly models = computed<readonly Model[]>(() => {
    const t = this.t();
    return [{ name: t.auto }, { name: t.agentMode, badge: t.beta }, { name: t.planMode }];
  });

  protected readonly mentions = signal<readonly string[]>([]);
  protected readonly mentionOpen = signal(false);
  protected readonly selectedIndex = signal(0);
  protected readonly selectedModel = computed(() => this.models()[this.selectedIndex()]);
  protected readonly hasMentions = computed(() => this.mentions().length > 0);

  protected readonly grouped = computed(() => {
    const available = this.mentionable().filter((item) => !this.mentions().includes(item.title));
    return (['page', 'user'] as const)
      .map((type) => ({ type, items: available.filter((item) => item.type === type) }))
      .filter((group) => group.items.length > 0);
  });
  protected readonly mentionedItems = computed(() =>
    this.mentions()
      .map((title) => this.mentionable().find((item) => item.title === title))
      .filter((item): item is Mentionable => !!item),
  );

  protected addMention(title: string): void {
    this.mentions.update((list) => [...list, title]);
    this.mentionOpen.set(false);
  }

  protected removeMention(title: string): void {
    this.mentions.update((list) => list.filter((m) => m !== title));
  }
}
