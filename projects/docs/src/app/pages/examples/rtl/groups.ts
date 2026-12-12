import { Component, computed, signal } from '@angular/core';
import {
  LucideArchive,
  LucideArrowLeft,
  LucideArrowRight,
  LucideArrowUp,
  LucideAudioLines,
  LucideBot,
  LucideCalendarPlus,
  LucideChevronDown,
  LucideClock,
  LucideEllipsis,
  LucideListFilter,
  LucideMailCheck,
  LucidePlus,
  LucideSearch,
  LucideTag,
  LucideTrash2,
} from '@lucide/angular';
import { Button, buttonVariants, type ButtonVariant } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  inputGroupButtonVariants,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  type InputGroupButtonSize,
} from '@/components/ui/input-group/input-group';
import { Label } from '@/components/ui/label/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Separator } from '@/components/ui/separator/separator';
import { Textarea } from '@/components/ui/textarea/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { PopupLazy } from '@/lib/popup';
import { cn, override } from '@/lib/utils';
import { SiteIcon } from '../../../site/icons';
import { tablerCheck, tablerChevronDown, tablerInfoCircle, tablerPlus, tablerStar } from './icons';
import { formatNumber, injectRtl } from './language';

/** InputGroupButton's look, for a popup trigger that brings its own button behavior. */
export const inputGroupButtonClasses = (variant: ButtonVariant, size: InputGroupButtonSize, extra = '') =>
  override(cn(buttonVariants({ variant, size: 'default' }), inputGroupButtonVariants({ size })), extra);

const demoText = {
  ar: {
    goBack: 'رجوع',
    archive: 'أرشفة',
    report: 'إبلاغ',
    snooze: 'تأجيل',
    moreOptions: 'خيارات أخرى',
    markAsRead: 'تحديد كمقروء',
    addToCalendar: 'إضافة إلى التقويم',
    addToList: 'إضافة إلى القائمة',
    labelAs: 'تصنيف كـ...',
    personal: 'شخصي',
    work: 'عمل',
    other: 'أخرى',
    trash: 'حذف',
  },
  he: {
    goBack: 'חזור',
    archive: 'ארכיון',
    report: 'דווח',
    snooze: 'נודניק',
    moreOptions: 'אפשרויות נוספות',
    markAsRead: 'סמן כנקרא',
    addToCalendar: 'הוסף ליומן',
    addToList: 'הוסף לרשימה',
    labelAs: 'תייג כ...',
    personal: 'אישי',
    work: 'עבודה',
    other: 'אחר',
    trash: 'מחק',
  },
};

// Upstream's examples/rtl/components/button-group-demo.tsx.
@Component({
  selector: 'docs-rtl-button-group-demo',
  imports: [
    Button,
    ButtonGroup,
    LucideArchive,
    LucideArrowLeft,
    LucideCalendarPlus,
    LucideClock,
    LucideEllipsis,
    LucideListFilter,
    LucideMailCheck,
    LucideTag,
    LucideTrash2,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
  ],
  host: { class: 'contents' },
  template: `
    <div dir="rtl">
      <div t0ButtonGroup>
        <div t0ButtonGroup class="hidden sm:flex">
          <button t0Button variant="outline" size="icon-sm" [attr.aria-label]="t().goBack">
            <svg lucideArrowLeft class="rtl:rotate-180" />
          </button>
        </div>
        <div t0ButtonGroup>
          <button t0Button variant="outline" size="sm">{{ t().archive }}</button>
          <button t0Button variant="outline" size="sm">{{ t().report }}</button>
        </div>
        <div t0ButtonGroup>
          <button t0Button variant="outline" size="sm">{{ t().snooze }}</button>
          <ng-container t0Menu>
            <button t0MenuTrigger variant="outline" size="icon-sm" [attr.aria-label]="t().moreOptions">
              <svg lucideEllipsis />
            </button>
            <div t0MenuContent align="start" dir="rtl" [attr.data-lang]="lang()" class="w-44">
              <ng-container *t0PopupLazy>
                <div t0MenuGroup>
                  <div t0MenuItem value="read"><svg lucideMailCheck /> {{ t().markAsRead }}</div>
                  <div t0MenuItem value="archive"><svg lucideArchive /> {{ t().archive }}</div>
                </div>
                <div t0MenuSeparator></div>
                <div t0MenuGroup>
                  <div t0MenuItem value="snooze"><svg lucideClock /> {{ t().snooze }}</div>
                  <div t0MenuItem value="calendar"><svg lucideCalendarPlus /> {{ t().addToCalendar }}</div>
                  <div t0MenuItem value="list"><svg lucideListFilter /> {{ t().addToList }}</div>
                  <ng-container t0MenuSub>
                    <div t0MenuSubTrigger><svg lucideTag /> {{ t().labelAs }}</div>
                    <div t0MenuSubContent side="left" dir="rtl" [attr.data-lang]="lang()">
                      <div t0MenuRadioGroup [value]="label()" (valueChange)="label.set($event)">
                        <div t0MenuRadioItem value="personal">{{ t().personal }}</div>
                        <div t0MenuRadioItem value="work">{{ t().work }}</div>
                        <div t0MenuRadioItem value="other">{{ t().other }}</div>
                      </div>
                    </div>
                  </ng-container>
                </div>
                <div t0MenuSeparator></div>
                <div t0MenuGroup>
                  <div t0MenuItem value="trash" variant="destructive"><svg lucideTrash2 /> {{ t().trash }}</div>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
})
export class RtlButtonGroupDemo {
  readonly #rtl = injectRtl(demoText);
  protected readonly lang = this.#rtl.lang;
  protected readonly t = this.#rtl.t;
  protected readonly label = signal<string | null>('personal');
}

const nestedText = {
  ar: { locale: 'ar-SA', previous: 'السابق', next: 'التالي' },
  he: { locale: 'he-IL', previous: 'הקודם', next: 'הבא' },
};

// Upstream's examples/rtl/components/button-group-nested.tsx.
@Component({
  selector: 'docs-rtl-button-group-nested',
  imports: [Button, ButtonGroup, LucideArrowLeft, LucideArrowRight],
  host: { class: 'contents' },
  template: `
    <div t0ButtonGroup dir="rtl">
      <div t0ButtonGroup>
        @for (page of pages(); track $index) {
          <button t0Button variant="outline" size="sm">{{ page }}</button>
        }
      </div>
      <div t0ButtonGroup>
        <button t0Button variant="outline" size="icon-sm" [attr.aria-label]="t().previous">
          <svg lucideArrowLeft class="rtl:rotate-180" />
        </button>
        <button t0Button variant="outline" size="icon-sm" [attr.aria-label]="t().next">
          <svg lucideArrowRight class="rtl:rotate-180" />
        </button>
      </div>
    </div>
  `,
})
export class RtlButtonGroupNested {
  protected readonly t = injectRtl(nestedText).t;
  protected readonly pages = computed(() => [1, 2, 3].map((n) => formatNumber(n, this.t().locale)));
}

const popoverText = {
  ar: {
    copilot: 'المساعد',
    openPopover: 'فتح القائمة',
    agentTasks: 'مهام الوكيل',
    placeholder: 'صف مهمتك بلغة طبيعية.',
    startTask: 'ابدأ مهمة جديدة مع المساعد',
    description: 'صف مهمتك بلغة طبيعية. سيعمل المساعد في الخلفية ويفتح طلب سحب لمراجعتك.',
  },
  he: {
    copilot: 'עוזר',
    openPopover: 'פתח תפריט',
    agentTasks: 'משימות סוכן',
    placeholder: 'תאר את המשימה שלך בשפה טבעית.',
    startTask: 'התחל משימה חדשה עם העוזר',
    description: 'תאר את המשימה שלך בשפה טבעית. העוזר יעבוד ברקע ויפתח בקשת משיכה לבדיקתך.',
  },
};

// Upstream's examples/rtl/components/button-group-popover.tsx.
@Component({
  selector: 'docs-rtl-button-group-popover',
  imports: [Button, ButtonGroup, LucideBot, LucideChevronDown, Popover, PopoverContent, PopoverTrigger, PopupLazy, Separator, Textarea],
  host: { class: 'contents' },
  template: `
    <div t0ButtonGroup dir="rtl">
      <button t0Button variant="outline" size="sm"><svg lucideBot /> {{ t().copilot }}</button>
      <ng-container t0Popover>
        <button t0PopoverTrigger variant="outline" size="icon-sm" [attr.aria-label]="t().openPopover">
          <svg lucideChevronDown />
        </button>
        <div t0PopoverContent align="start" dir="rtl" [attr.data-lang]="lang()" class="p-0">
          <ng-container *t0PopupLazy>
            <div class="px-4 py-3">
              <div class="text-sm font-medium">{{ t().agentTasks }}</div>
            </div>
            <div t0Separator></div>
            <div class="p-4 text-sm *:[p:not(:last-child)]:mb-2">
              <textarea t0Textarea [placeholder]="t().placeholder" [attr.aria-label]="t().agentTasks" class="mb-4 resize-none"></textarea>
              <p class="font-medium">{{ t().startTask }}</p>
              <p class="text-muted-foreground">{{ t().description }}</p>
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class RtlButtonGroupPopover {
  readonly #rtl = injectRtl(popoverText);
  protected readonly lang = this.#rtl.lang;
  protected readonly t = this.#rtl.t;
}

const inputGroupGroupText = {
  ar: { add: 'إضافة', voicePlaceholder: 'سجل وأرسل صوتًا...', messagePlaceholder: 'أرسل رسالة...', voiceMode: 'الوضع الصوتي' },
  he: { add: 'הוסף', voicePlaceholder: 'הקלט ושלח אודיו...', messagePlaceholder: 'שלח הודעה...', voiceMode: 'מצב קולי' },
};

// Upstream's examples/rtl/components/button-group-input-group.tsx.
@Component({
  selector: 'docs-rtl-button-group-input-group',
  imports: [
    Button,
    ButtonGroup,
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    LucideAudioLines,
    LucidePlus,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  host: { class: 'contents' },
  template: `
    <div t0ButtonGroup dir="rtl">
      <div t0ButtonGroup>
        <button t0Button variant="outline" size="icon" [attr.aria-label]="t().add"><svg lucidePlus /></button>
      </div>
      <div t0ButtonGroup class="flex-1">
        <div t0InputGroup>
          <input
            t0InputGroupInput
            [placeholder]="voiceEnabled() ? t().voicePlaceholder : t().messagePlaceholder"
            [attr.aria-label]="voiceEnabled() ? t().voicePlaceholder : t().messagePlaceholder"
            [disabled]="voiceEnabled()"
          />
          <div t0InputGroupAddon align="inline-end">
            <ng-container t0Tooltip>
              <button
                t0InputGroupButton
                t0TooltipTrigger
                (action)="voiceEnabled.set(!voiceEnabled())"
                [attr.data-active]="voiceEnabled()"
                class="data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
                [attr.aria-pressed]="voiceEnabled()"
                size="icon-xs"
                [attr.aria-label]="t().voiceMode"
              >
                <svg lucideAudioLines />
              </button>
              <div t0TooltipContent>{{ t().voiceMode }}</div>
            </ng-container>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class RtlButtonGroupInputGroup {
  protected readonly t = injectRtl(inputGroupGroupText).t;
  protected readonly voiceEnabled = signal(false);
}

const inputGroupDemoText = {
  ar: {
    search: 'بحث...',
    results: '12 نتيجة',
    example: 'example.com',
    tooltipContent: 'هذا محتوى في تلميح.',
    askSearchChat: 'اسأل، ابحث أو تحدث...',
    add: 'إضافة',
    auto: 'تلقائي',
    agent: 'وكيل',
    manual: 'يدوي',
    used: '52% مستخدم',
    send: 'إرسال',
  },
  he: {
    search: 'חיפוש...',
    results: '12 תוצאות',
    example: 'example.com',
    tooltipContent: 'זה תוכן בטולטיפ.',
    askSearchChat: 'שאל, חפש או שוחח...',
    add: 'הוסף',
    auto: 'אוטומטי',
    agent: 'סוכן',
    manual: 'ידני',
    used: '52% בשימוש',
    send: 'שלח',
  },
};

// Upstream's examples/rtl/components/input-group-demo.tsx.
@Component({
  selector: 'docs-rtl-input-group-demo',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    InputGroupText,
    InputGroupTextarea,
    LucideArrowUp,
    LucideSearch,
    Menu,
    MenuContent,
    MenuItem,
    MenuTrigger,
    PopupLazy,
    Separator,
    SiteIcon,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  host: { class: 'contents' },
  template: `
    <div dir="rtl" class="grid w-full max-w-sm gap-6">
      <div t0InputGroup>
        <input t0InputGroupInput [placeholder]="t().search" [attr.aria-label]="t().search" />
        <div t0InputGroupAddon><svg lucideSearch /></div>
        <div t0InputGroupAddon align="inline-end">{{ t().results }}</div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput [placeholder]="t().example" [attr.aria-label]="t().example" />
        <div t0InputGroupAddon align="inline-end">
          <ng-container t0Tooltip>
            <button t0InputGroupButton t0TooltipTrigger class="rounded-full" size="icon-xs" [attr.aria-label]="t().add">
              <svg [siteIcon]="info"></svg>
            </button>
            <div t0TooltipContent>{{ t().tooltipContent }}</div>
          </ng-container>
        </div>
      </div>
      <div t0InputGroup>
        <textarea t0InputGroupTextarea [placeholder]="t().askSearchChat" [attr.aria-label]="t().askSearchChat"></textarea>
        <div t0InputGroupAddon align="block-end">
          <button t0InputGroupButton variant="outline" class="rounded-full" size="icon-xs" [attr.aria-label]="t().add">
            <svg [siteIcon]="plus"></svg>
          </button>
          <ng-container t0Menu>
            <button t0MenuTrigger [class]="ghostXs" [attr.aria-label]="t().auto"><svg [siteIcon]="chevronDown"></svg></button>
            <div t0MenuContent side="top" align="start">
              <ng-container *t0PopupLazy>
                <div t0MenuItem value="auto">{{ t().auto }}</div>
                <div t0MenuItem value="agent">{{ t().agent }}</div>
                <div t0MenuItem value="manual">{{ t().manual }}</div>
              </ng-container>
            </div>
          </ng-container>
          <span t0InputGroupText class="ms-auto">{{ t().used }}</span>
          <div t0Separator orientation="vertical" class="h-4!"></div>
          <button t0InputGroupButton variant="default" class="rounded-full" size="icon-xs">
            <svg lucideArrowUp />
            <span class="sr-only">{{ t().send }}</span>
          </button>
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput placeholder="shadcn" aria-label="shadcn" />
        <div t0InputGroupAddon align="inline-end">
          <div class="flex size-4 items-center justify-center rounded-full bg-primary text-foreground">
            <svg [siteIcon]="check" class="size-3 text-white"></svg>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class RtlInputGroupDemo {
  protected readonly t = injectRtl(inputGroupDemoText).t;
  protected readonly info = tablerInfoCircle;
  protected readonly plus = tablerPlus;
  protected readonly chevronDown = tablerChevronDown;
  protected readonly check = tablerCheck;
  protected readonly ghostXs = inputGroupButtonClasses('ghost', 'xs');
}

const inputGroupButtonText = {
  ar: {
    inputLabel: 'السعر',
    info: 'معلومات',
    priceInfo: 'أدخل السعر بالريال السعودي.',
    priceDescription: 'سيتم تحويل السعر تلقائياً.',
    favorite: 'مفضل',
    currency: 'ر.س',
  },
  he: {
    inputLabel: 'מחיר',
    info: 'מידע',
    priceInfo: 'הזן את המחיר בשקלים.',
    priceDescription: 'המחיר יומר אוטומטית.',
    favorite: 'מועדף',
    currency: '₪',
  },
};

// Upstream's examples/rtl/components/input-group-button.tsx.
@Component({
  selector: 'docs-rtl-input-group-button',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
    Label,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
    SiteIcon,
  ],
  host: { class: 'contents' },
  template: `
    <div dir="rtl" class="grid w-full max-w-sm gap-6">
      <label t0Label for="input-secure-rtl" class="sr-only">{{ t().inputLabel }}</label>
      <div t0InputGroup class="[--radius:9999px]">
        <input t0InputGroupInput id="input-secure-rtl" class="pr-0.5!" />
        <div t0InputGroupAddon>
          <ng-container t0Popover>
            <button t0PopoverTrigger [class]="secondaryIconXs" [attr.aria-label]="t().info">
              <svg [siteIcon]="info"></svg>
            </button>
            <div
              t0PopoverContent
              align="end"
              [alignOffset]="10"
              class="flex flex-col gap-1 rounded-xl text-sm"
              [attr.data-lang]="lang()"
              dir="rtl"
            >
              <ng-container *t0PopupLazy>
                <p class="font-medium">{{ t().priceInfo }}</p>
                <p>{{ t().priceDescription }}</p>
              </ng-container>
            </div>
          </ng-container>
        </div>
        <div t0InputGroupAddon class="text-muted-foreground">{{ t().currency }}</div>
        <div t0InputGroupAddon align="inline-end">
          <button t0InputGroupButton (action)="isFavorite.set(!isFavorite())" size="icon-xs" [attr.aria-label]="t().favorite">
            <svg
              [siteIcon]="star"
              [attr.data-favorite]="isFavorite()"
              class="data-[favorite=true]:fill-primary data-[favorite=true]:stroke-primary"
            ></svg>
          </button>
        </div>
      </div>
    </div>
  `,
})
export class RtlInputGroupButton {
  readonly #rtl = injectRtl(inputGroupButtonText);
  protected readonly lang = this.#rtl.lang;
  protected readonly t = this.#rtl.t;
  protected readonly info = tablerInfoCircle;
  protected readonly star = tablerStar;
  protected readonly isFavorite = signal(false);
  protected readonly secondaryIconXs = inputGroupButtonClasses('secondary', 'icon-xs');
}
