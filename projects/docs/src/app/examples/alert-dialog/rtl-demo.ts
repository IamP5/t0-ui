import { Component } from '@angular/core';
import { LucideBluetooth } from '@lucide/angular';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog/alert-dialog';
import { PopupLazy } from '@/lib/popup';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  showDialog: string;
  showDialogLabel: string;
  showDialogSm: string;
  title: string;
  description: string;
  cancel: string;
  continue: string;
  smallTitle: string;
  smallDescription: string;
  dontAllow: string;
  allow: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      showDialog: 'Show Dialog',
      showDialogLabel: 'Show Dialog (default)',
      showDialogSm: 'Show Dialog (sm)',
      title: 'Are you absolutely sure?',
      description: 'This action cannot be undone. This will permanently delete your account from our servers.',
      cancel: 'Cancel',
      continue: 'Continue',
      smallTitle: 'Allow accessory to connect?',
      smallDescription: 'Do you want to allow the USB accessory to connect to this device?',
      dontAllow: "Don't allow",
      allow: 'Allow',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      showDialog: 'إظهار الحوار',
      showDialogLabel: 'إظهار الحوار (افتراضي)',
      showDialogSm: 'إظهار الحوار (صغير)',
      title: 'هل أنت متأكد تمامًا؟',
      description: 'لا يمكن التراجع عن هذا الإجراء. سيؤدي هذا إلى حذف حسابك نهائيًا من خوادمنا.',
      cancel: 'إلغاء',
      continue: 'متابعة',
      smallTitle: 'السماح للملحق بالاتصال؟',
      smallDescription: 'هل تريد السماح لملحق USB بالاتصال بهذا الجهاز؟',
      dontAllow: 'عدم السماح',
      allow: 'السماح',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      showDialog: 'הצג דיאלוג',
      showDialogLabel: 'הצג דיאלוג (רגיל)',
      showDialogSm: 'הצג דיאלוג (קטן)',
      title: 'האם אתה בטוח לחלוטין?',
      description: 'פעולה זו לא ניתנת לביטול. זה ימחק לצמיתות את החשבון שלך מהשרתים שלנו.',
      cancel: 'ביטול',
      continue: 'המשך',
      smallTitle: 'לאפשר להתקן להתחבר?',
      smallDescription: 'האם אתה רוצה לאפשר להתקן USB להתחבר למכשיר זה?',
      dontAllow: 'אל תאפשר',
      allow: 'אפשר',
    },
  },
};

// The first trigger's words begin the second's, so it is named with its size for agents.
@Component({
  selector: 'docs-alert-dialog-rtl-demo',
  imports: [
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogTrigger,
    LucideBluetooth,
    PopupLazy,
  ],
  template: `
    <div class="flex gap-4" [attr.dir]="dir()">
      <ng-container t0AlertDialog>
        <button t0AlertDialogTrigger variant="outline" [attr.aria-label]="t().showDialogLabel">{{ t().showDialog }}</button>
        <div t0AlertDialogBackdrop></div>
        <div t0AlertDialogContent [attr.dir]="dir()" [attr.data-lang]="dir() === 'rtl' ? language() : null">
          <ng-container *t0PopupLazy>
            <div t0AlertDialogHeader>
              <h2 t0AlertDialogTitle>{{ t().title }}</h2>
              <p t0AlertDialogDescription>{{ t().description }}</p>
            </div>
            <div t0AlertDialogFooter>
              <button t0AlertDialogClose>{{ t().cancel }}</button>
              <button t0AlertDialogClose value="confirm" variant="default" data-agent-confirm="Permanently deletes your account">
                {{ t().continue }}
              </button>
            </div>
          </ng-container>
        </div>
      </ng-container>
      <ng-container t0AlertDialog>
        <button t0AlertDialogTrigger variant="outline">{{ t().showDialogSm }}</button>
        <div t0AlertDialogBackdrop></div>
        <div
          t0AlertDialogContent
          size="sm"
          [attr.dir]="dir()"
          [attr.data-lang]="dir() === 'rtl' ? language() : null"
        >
          <ng-container *t0PopupLazy>
            <div t0AlertDialogHeader>
              <div t0AlertDialogMedia>
                <svg lucideBluetooth />
              </div>
              <h2 t0AlertDialogTitle>{{ t().smallTitle }}</h2>
              <p t0AlertDialogDescription>{{ t().smallDescription }}</p>
            </div>
            <div t0AlertDialogFooter>
              <button t0AlertDialogClose>{{ t().dontAllow }}</button>
              <button t0AlertDialogClose value="confirm" variant="default">{{ t().allow }}</button>
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class AlertDialogRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
}
