import { Component } from '@angular/core';
import { LucideBadgeCheck, LucideChevronRight, LucidePlus } from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from '@/components/ui/avatar/avatar';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { Spinner } from '@/components/ui/spinner/spinner';
import { injectRtl } from './language';

const emptyAvatarText = {
  ar: { title: 'لا يوجد أعضاء في الفريق', description: 'قم بدعوة فريقك للتعاون في هذا المشروع.', invite: 'دعوة أعضاء' },
  he: { title: 'אין חברי צוות', description: 'הזמן את הצוות שלך לשתף פעולה בפרויקט זה.', invite: 'הזמן חברים' },
};

// Upstream's examples/rtl/components/empty-avatar-group.tsx.
@Component({
  selector: 'docs-rtl-empty-avatar-group',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarGroup,
    AvatarImage,
    Button,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucidePlus,
  ],
  host: { class: 'contents' },
  template: `
    <div t0Empty class="flex-none border py-10" dir="rtl">
      <div t0EmptyHeader>
        <div t0EmptyMedia>
          <div t0AvatarGroup class="grayscale">
            <span t0Avatar>
              <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
              <span t0AvatarFallback>CN</span>
            </span>
            <span t0Avatar>
              <img t0AvatarImage src="https://github.com/maxleiter.png" alt="@maxleiter" />
              <span t0AvatarFallback>LR</span>
            </span>
            <span t0Avatar>
              <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@evilrabbit" />
              <span t0AvatarFallback>ER</span>
            </span>
          </div>
        </div>
        <div t0EmptyTitle>{{ t().title }}</div>
        <div t0EmptyDescription>{{ t().description }}</div>
      </div>
      <div t0EmptyContent>
        <button t0Button size="sm"><svg lucidePlus /> {{ t().invite }}</button>
      </div>
    </div>
  `,
})
export class RtlEmptyAvatarGroup {
  protected readonly t = injectRtl(emptyAvatarText).t;
}

const spinnerBadgeText = {
  ar: { syncing: 'جارٍ المزامنة', updating: 'جارٍ التحديث', loading: 'جارٍ التحميل' },
  he: { syncing: 'מסנכרן', updating: 'מעדכן', loading: 'טוען' },
};

// Upstream's examples/rtl/components/spinner-badge.tsx.
@Component({
  selector: 'docs-rtl-spinner-badge',
  imports: [Badge, Spinner],
  host: { class: 'contents' },
  template: `
    <div dir="rtl" class="flex items-center gap-2">
      <span t0Badge><svg t0Spinner></svg> {{ t().syncing }}</span>
      <span t0Badge variant="secondary"><svg t0Spinner></svg> {{ t().updating }}</span>
      <span t0Badge variant="outline"><svg t0Spinner></svg> {{ t().loading }}</span>
    </div>
  `,
})
export class RtlSpinnerBadge {
  protected readonly t = injectRtl(spinnerBadgeText).t;
}

const spinnerEmptyText = {
  ar: { title: 'جارٍ معالجة طلبك', description: 'يرجى الانتظار بينما نعالج طلبك. لا تقم بتحديث الصفحة.', cancel: 'إلغاء' },
  he: { title: 'מעבד את הבקשה שלך', description: 'אנא המתן בזמן שאנו מעבדים את בקשתך. אל תרענן את הדף.', cancel: 'ביטול' },
};

// Upstream's examples/rtl/components/spinner-empty.tsx.
@Component({
  selector: 'docs-rtl-spinner-empty',
  imports: [Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Spinner],
  host: { class: 'contents' },
  template: `
    <div t0Empty class="w-full border md:p-6" dir="rtl">
      <div t0EmptyHeader>
        <div t0EmptyMedia variant="icon"><svg t0Spinner></svg></div>
        <div t0EmptyTitle>{{ t().title }}</div>
        <div t0EmptyDescription>{{ t().description }}</div>
      </div>
      <div t0EmptyContent>
        <button t0Button variant="outline" size="sm">{{ t().cancel }}</button>
      </div>
    </div>
  `,
})
export class RtlSpinnerEmpty {
  protected readonly t = injectRtl(spinnerEmptyText).t;
}

const itemText = {
  ar: {
    twoFactor: 'المصادقة الثنائية',
    twoFactorDescription: 'التحقق عبر البريد الإلكتروني أو رقم الهاتف.',
    enable: 'تفعيل',
    verified: 'تم التحقق من ملفك الشخصي.',
  },
  he: {
    twoFactor: 'אימות דו-שלבי',
    twoFactorDescription: 'אמת באמצעות אימייל או מספר טלפון.',
    enable: 'הפעל',
    verified: 'הפרופיל שלך אומת.',
  },
};

// Upstream's examples/rtl/components/item-demo.tsx.
@Component({
  selector: 'docs-rtl-item-demo',
  imports: [Button, Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle, LucideBadgeCheck, LucideChevronRight],
  host: { class: 'contents' },
  template: `
    <div dir="rtl" class="flex w-full max-w-md flex-col gap-6">
      <div t0Item variant="outline">
        <div t0ItemContent>
          <div t0ItemTitle>{{ t().twoFactor }}</div>
          <p t0ItemDescription class="text-pretty xl:hidden 2xl:block">{{ t().twoFactorDescription }}</p>
        </div>
        <div t0ItemActions>
          <button t0Button size="sm">{{ t().enable }}</button>
        </div>
      </div>
      <div t0Item variant="outline" size="sm">
        <div t0ItemMedia><svg lucideBadgeCheck class="size-5" /></div>
        <div t0ItemContent>
          <div t0ItemTitle>{{ t().verified }}</div>
        </div>
        <div t0ItemActions><svg lucideChevronRight class="size-4 rtl:rotate-180" /></div>
      </div>
    </div>
  `,
})
export class RtlItemDemo {
  protected readonly t = injectRtl(itemText).t;
}
