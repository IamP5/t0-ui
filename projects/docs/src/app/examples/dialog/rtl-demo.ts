import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { Field, FieldGroup } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { PopupLazy } from '@/lib/popup';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  openDialog: string;
  editProfile: string;
  description: string;
  name: string;
  username: string;
  cancel: string;
  saveChanges: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      openDialog: 'Open Dialog',
      editProfile: 'Edit profile',
      description: "Make changes to your profile here. Click save when you're done.",
      name: 'Name',
      username: 'Username',
      cancel: 'Cancel',
      saveChanges: 'Save changes',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      openDialog: 'فتح الحوار',
      editProfile: 'تعديل الملف الشخصي',
      description: 'قم بإجراء تغييرات على ملفك الشخصي هنا. انقر فوق حفظ عند الانتهاء.',
      name: 'الاسم',
      username: 'اسم المستخدم',
      cancel: 'إلغاء',
      saveChanges: 'حفظ التغييرات',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      openDialog: 'פתח דיאלוג',
      editProfile: 'ערוך פרופיל',
      description: 'בצע שינויים בפרופיל שלך כאן. לחץ על שמור כשתסיים.',
      name: 'שם',
      username: 'שם משתמש',
      cancel: 'בטל',
      saveChanges: 'שמור שינויים',
    },
  },
};

@Component({
  selector: 'docs-dialog-rtl-demo',
  imports: [
    Button,
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Field,
    FieldGroup,
    Input,
    Label,
    PopupLazy,
  ],
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="outline">{{ t().openDialog }}</button>
      <div t0DialogBackdrop></div>
      <div
        t0DialogContent
        class="sm:max-w-sm"
        [attr.dir]="dir()"
        [attr.data-lang]="dir() === 'rtl' ? language() : null"
      >
        <form *t0PopupLazy class="contents" (submit)="$event.preventDefault()">
          <div t0DialogHeader>
            <h2 t0DialogTitle>{{ t().editProfile }}</h2>
            <p t0DialogDescription>{{ t().description }}</p>
          </div>
          <div t0FieldGroup>
            <div t0Field>
              <label t0Label for="dialog-rtl-name">{{ t().name }}</label>
              <input t0Input id="dialog-rtl-name" name="name" defaultValue="Pedro Duarte" />
            </div>
            <div t0Field>
              <label t0Label for="dialog-rtl-username">{{ t().username }}</label>
              <input t0Input id="dialog-rtl-username" name="username" defaultValue="@peduarte" />
            </div>
          </div>
          <div t0DialogFooter>
            <button t0DialogClose variant="outline">{{ t().cancel }}</button>
            <button t0Button type="submit">{{ t().saveChanges }}</button>
          </div>
        </form>
      </div>
    </ng-container>
  `,
})
export class DialogRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
}
