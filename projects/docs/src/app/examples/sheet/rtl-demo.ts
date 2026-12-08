import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  Sheet,
  SheetBackdrop,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet/sheet';
import { PopupLazy } from '@/lib/popup';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  open: string;
  editProfile: string;
  description: string;
  name: string;
  username: string;
  save: string;
  cancel: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      open: 'Open',
      editProfile: 'Edit profile',
      description: "Make changes to your profile here. Click save when you're done.",
      name: 'Name',
      username: 'Username',
      save: 'Save changes',
      cancel: 'Cancel',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      open: 'فتح',
      editProfile: 'تعديل الملف الشخصي',
      description: 'قم بإجراء تغييرات على ملفك الشخصي هنا. انقر حفظ عند الانتهاء.',
      name: 'الاسم',
      username: 'اسم المستخدم',
      save: 'حفظ التغييرات',
      cancel: 'إلغاء',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      open: 'פתח',
      editProfile: 'עריכת פרופיל',
      description: 'בצע שינויים בפרופיל שלך כאן. לחץ שמור כשתסיים.',
      name: 'שם',
      username: 'שם משתמש',
      save: 'שמור שינויים',
      cancel: 'ביטול',
    },
  },
};

@Component({
  selector: 'docs-sheet-rtl-demo',
  imports: [
    Button,
    Field,
    FieldGroup,
    FieldLabel,
    Input,
    PopupLazy,
    Sheet,
    SheetBackdrop,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
  ],
  template: `
    <ng-container t0Sheet>
      <button t0SheetTrigger variant="outline" [attr.dir]="dir()">{{ t().open }}</button>
      <div t0SheetBackdrop></div>
      <div
        t0SheetContent
        [side]="dir() === 'rtl' ? 'left' : 'right'"
        [attr.dir]="dir()"
        [attr.data-lang]="dir() === 'rtl' ? language() : null"
      >
        <ng-container *t0PopupLazy>
          <div t0SheetHeader>
            <h2 t0SheetTitle>{{ t().editProfile }}</h2>
            <p t0SheetDescription>{{ t().description }}</p>
          </div>
          <div t0FieldGroup class="px-4">
            <div t0Field>
              <label t0FieldLabel>{{ t().name }}</label>
              <input t0Input defaultValue="Pedro Duarte" />
            </div>
            <div t0Field>
              <label t0FieldLabel>{{ t().username }}</label>
              <input t0Input defaultValue="peduarte" />
            </div>
          </div>
          <div t0SheetFooter>
            <button t0Button type="submit">{{ t().save }}</button>
            <button t0SheetClose variant="outline">{{ t().cancel }}</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class SheetRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
}
