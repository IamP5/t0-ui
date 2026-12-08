import { Component, computed } from '@angular/core';
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from '@/components/ui/menubar/menubar';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  menubar: string;
  file: string;
  newTab: string;
  newWindow: string;
  newIncognitoWindow: string;
  share: string;
  emailLink: string;
  messages: string;
  notes: string;
  print: string;
  edit: string;
  undo: string;
  redo: string;
  find: string;
  searchTheWeb: string;
  findItem: string;
  findNext: string;
  findPrevious: string;
  cut: string;
  copy: string;
  paste: string;
  view: string;
  bookmarksBar: string;
  fullUrls: string;
  reload: string;
  forceReload: string;
  toggleFullscreen: string;
  hideSidebar: string;
  profiles: string;
  andy: string;
  benoit: string;
  luis: string;
  editProfile: string;
  addProfile: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      menubar: 'Browser',
      file: 'File',
      newTab: 'New Tab',
      newWindow: 'New Window',
      newIncognitoWindow: 'New Incognito Window',
      share: 'Share',
      emailLink: 'Email link',
      messages: 'Messages',
      notes: 'Notes',
      print: 'Print...',
      edit: 'Edit',
      undo: 'Undo',
      redo: 'Redo',
      find: 'Find',
      searchTheWeb: 'Search the web',
      findItem: 'Find...',
      findNext: 'Find Next',
      findPrevious: 'Find Previous',
      cut: 'Cut',
      copy: 'Copy',
      paste: 'Paste',
      view: 'View',
      bookmarksBar: 'Bookmarks Bar',
      fullUrls: 'Full URLs',
      reload: 'Reload',
      forceReload: 'Force Reload',
      toggleFullscreen: 'Toggle Fullscreen',
      hideSidebar: 'Hide Sidebar',
      profiles: 'Profiles',
      andy: 'Andy',
      benoit: 'Benoit',
      luis: 'Luis',
      editProfile: 'Edit...',
      addProfile: 'Add Profile...',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      menubar: 'المتصفح',
      file: 'ملف',
      newTab: 'علامة تبويب جديدة',
      newWindow: 'نافذة جديدة',
      newIncognitoWindow: 'نافذة التصفح المتخفي الجديدة',
      share: 'مشاركة',
      emailLink: 'رابط البريد الإلكتروني',
      messages: 'الرسائل',
      notes: 'الملاحظات',
      print: 'طباعة...',
      edit: 'تعديل',
      undo: 'تراجع',
      redo: 'إعادة',
      find: 'بحث',
      searchTheWeb: 'البحث على الويب',
      findItem: 'بحث...',
      findNext: 'البحث التالي',
      findPrevious: 'البحث السابق',
      cut: 'قص',
      copy: 'نسخ',
      paste: 'لصق',
      view: 'عرض',
      bookmarksBar: 'شريط الإشارات المرجعية',
      fullUrls: 'عناوين URL الكاملة',
      reload: 'إعادة تحميل',
      forceReload: 'إعادة تحميل قسري',
      toggleFullscreen: 'تبديل وضع ملء الشاشة',
      hideSidebar: 'إخفاء الشريط الجانبي',
      profiles: 'الملفات الشخصية',
      andy: 'Andy',
      benoit: 'Benoit',
      luis: 'Luis',
      editProfile: 'تعديل...',
      addProfile: 'إضافة ملف شخصي...',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      menubar: 'דפדפן',
      file: 'קובץ',
      newTab: 'כרטיסייה חדשה',
      newWindow: 'חלון חדש',
      newIncognitoWindow: 'חלון גלישה בסתר חדש',
      share: 'שתף',
      emailLink: 'קישור אימייל',
      messages: 'הודעות',
      notes: 'הערות',
      print: 'הדפס...',
      edit: 'ערוך',
      undo: 'בטל',
      redo: 'בצע שוב',
      find: 'מצא',
      searchTheWeb: 'חפש באינטרנט',
      findItem: 'מצא...',
      findNext: 'מצא הבא',
      findPrevious: 'מצא הקודם',
      cut: 'גזור',
      copy: 'העתק',
      paste: 'הדבק',
      view: 'תצוגה',
      bookmarksBar: 'סרגל סימניות',
      fullUrls: 'כתובות URL מלאות',
      reload: 'רענן',
      forceReload: 'רענן בכוח',
      toggleFullscreen: 'החלף מסך מלא',
      hideSidebar: 'הסתר סרגל צד',
      profiles: 'פרופילים',
      andy: 'Andy',
      benoit: 'Benoit',
      luis: 'Luis',
      editProfile: 'ערוך...',
      addProfile: 'הוסף פרופיל...',
    },
  },
};

@Component({
  selector: 'docs-menubar-rtl-demo',
  imports: [
    Menubar,
    MenubarCheckboxItem,
    MenubarContent,
    MenubarGroup,
    MenubarItem,
    MenubarMenu,
    MenubarRadioGroup,
    MenubarRadioItem,
    MenubarSeparator,
    MenubarShortcut,
    MenubarSub,
    MenubarSubContent,
    MenubarSubTrigger,
    MenubarTrigger,
  ],
  template: `
    <div t0Menubar class="w-72" [attr.dir]="dir()" [attr.aria-label]="t().menubar">
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>{{ t().file }}</button>
        <div t0MenubarContent [attr.data-lang]="lang()">
          <div t0MenubarGroup>
            <div t0MenubarItem value="new-tab" shortcut="mod+t">{{ t().newTab }} <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="new-window" shortcut="mod+n">{{ t().newWindow }} <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="new-incognito-window" disabled>{{ t().newIncognitoWindow }}</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <ng-container t0MenubarSub>
              <div t0MenubarSubTrigger>{{ t().share }}</div>
              <div t0MenubarSubContent [attr.data-lang]="lang()">
                <div t0MenubarGroup>
                  <div t0MenubarItem value="email-link">{{ t().emailLink }}</div>
                  <div t0MenubarItem value="messages">{{ t().messages }}</div>
                  <div t0MenubarItem value="notes">{{ t().notes }}</div>
                </div>
              </div>
            </ng-container>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="print" shortcut="mod+p">{{ t().print }} <span t0MenubarShortcut></span></div>
          </div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>{{ t().edit }}</button>
        <div t0MenubarContent [attr.data-lang]="lang()">
          <div t0MenubarGroup>
            <div t0MenubarItem value="undo" shortcut="mod+z">{{ t().undo }} <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="redo" shortcut="mod+shift+z">{{ t().redo }} <span t0MenubarShortcut></span></div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <ng-container t0MenubarSub>
              <div t0MenubarSubTrigger>{{ t().find }}</div>
              <div t0MenubarSubContent [attr.data-lang]="lang()">
                <div t0MenubarGroup>
                  <div t0MenubarItem value="search-the-web">{{ t().searchTheWeb }}</div>
                </div>
                <div t0MenubarSeparator></div>
                <div t0MenubarGroup>
                  <div t0MenubarItem value="find">{{ t().findItem }}</div>
                  <div t0MenubarItem value="find-next">{{ t().findNext }}</div>
                  <div t0MenubarItem value="find-previous">{{ t().findPrevious }}</div>
                </div>
              </div>
            </ng-container>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="cut">{{ t().cut }}</div>
            <div t0MenubarItem value="copy">{{ t().copy }}</div>
            <div t0MenubarItem value="paste">{{ t().paste }}</div>
          </div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>{{ t().view }}</button>
        <div t0MenubarContent class="w-44" [attr.data-lang]="lang()">
          <div t0MenubarGroup>
            <div t0MenubarCheckboxItem value="bookmarks-bar">{{ t().bookmarksBar }}</div>
            <div t0MenubarCheckboxItem value="full-urls" defaultChecked>{{ t().fullUrls }}</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="reload" shortcut="mod+r" inset>{{ t().reload }} <span t0MenubarShortcut></span></div>
            <div t0MenubarItem value="force-reload" shortcut="mod+shift+r" disabled inset>
              {{ t().forceReload }} <span t0MenubarShortcut></span>
            </div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="toggle-fullscreen" inset>{{ t().toggleFullscreen }}</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="hide-sidebar" inset>{{ t().hideSidebar }}</div>
          </div>
        </div>
      </ng-container>
      <ng-container t0MenubarMenu>
        <button t0MenubarTrigger>{{ t().profiles }}</button>
        <div t0MenubarContent [attr.data-lang]="lang()">
          <div t0MenubarRadioGroup defaultValue="benoit">
            <div t0MenubarRadioItem value="andy">{{ t().andy }}</div>
            <div t0MenubarRadioItem value="benoit">{{ t().benoit }}</div>
            <div t0MenubarRadioItem value="luis">{{ t().luis }}</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="edit-profile" inset>{{ t().editProfile }}</div>
          </div>
          <div t0MenubarSeparator></div>
          <div t0MenubarGroup>
            <div t0MenubarItem value="add-profile" inset>{{ t().addProfile }}</div>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class MenubarRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly lang = computed(() => (this.dir() === 'rtl' ? this.#translation.language() : null));
}
