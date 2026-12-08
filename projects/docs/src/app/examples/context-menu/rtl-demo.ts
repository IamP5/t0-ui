import { Component, computed, signal } from '@angular/core';
import { LucideArrowLeft, LucideArrowRight, LucideRotateCw } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
} from '@/components/ui/context-menu/context-menu';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  area: string;
  rightClick: string;
  longPress: string;
  navigation: string;
  back: string;
  forward: string;
  reload: string;
  moreTools: string;
  savePage: string;
  createShortcut: string;
  nameWindow: string;
  developerTools: string;
  delete: string;
  showBookmarks: string;
  showFullUrls: string;
  people: string;
  pedro: string;
  colm: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      area: 'Page',
      rightClick: 'Right click here',
      longPress: 'Long press here',
      navigation: 'Navigation',
      back: 'Back',
      forward: 'Forward',
      reload: 'Reload',
      moreTools: 'More Tools',
      savePage: 'Save Page...',
      createShortcut: 'Create Shortcut...',
      nameWindow: 'Name Window...',
      developerTools: 'Developer Tools',
      delete: 'Delete',
      showBookmarks: 'Show Bookmarks',
      showFullUrls: 'Show Full URLs',
      people: 'People',
      pedro: 'Pedro Duarte',
      colm: 'Colm Tuite',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      area: 'الصفحة',
      rightClick: 'انقر بزر الماوس الأيمن هنا',
      longPress: 'اضغط مطولاً هنا',
      navigation: 'التنقل',
      back: 'رجوع',
      forward: 'تقدم',
      reload: 'إعادة تحميل',
      moreTools: 'المزيد من الأدوات',
      savePage: 'حفظ الصفحة...',
      createShortcut: 'إنشاء اختصار...',
      nameWindow: 'تسمية النافذة...',
      developerTools: 'أدوات المطور',
      delete: 'حذف',
      showBookmarks: 'إظهار الإشارات المرجعية',
      showFullUrls: 'إظهار عناوين URL الكاملة',
      people: 'الأشخاص',
      pedro: 'Pedro Duarte',
      colm: 'Colm Tuite',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      area: 'עמוד',
      rightClick: 'לחץ לחיצה ימנית כאן',
      longPress: 'לחץ לחיצה ארוכה כאן',
      navigation: 'ניווט',
      back: 'חזור',
      forward: 'קדימה',
      reload: 'רענן',
      moreTools: 'כלים נוספים',
      savePage: 'שמור עמוד...',
      createShortcut: 'צור קיצור דרך...',
      nameWindow: 'שם חלון...',
      developerTools: 'כלי מפתח',
      delete: 'מחק',
      showBookmarks: 'הצג סימניות',
      showFullUrls: 'הצג כתובות URL מלאות',
      people: 'אנשים',
      pedro: 'Pedro Duarte',
      colm: 'Colm Tuite',
    },
  },
};

@Component({
  selector: 'docs-context-menu-rtl-demo',
  imports: [
    ContextMenu,
    ContextMenuCheckboxItem,
    ContextMenuContent,
    ContextMenuGroup,
    ContextMenuItem,
    ContextMenuLabel,
    ContextMenuRadioGroup,
    ContextMenuRadioItem,
    ContextMenuSeparator,
    ContextMenuShortcut,
    ContextMenuSub,
    ContextMenuSubContent,
    ContextMenuSubTrigger,
    MenuContextTrigger,
    PopupLazy,
    LucideArrowLeft,
    LucideArrowRight,
    LucideRotateCw,
  ],
  template: `
    <ng-container t0ContextMenu>
      <div
        t0MenuContextTrigger
        tabindex="0"
        [attr.aria-label]="t().area"
        [attr.dir]="dir()"
        class="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed text-sm"
      >
        <span class="hidden pointer-fine:inline-block">{{ t().rightClick }}</span>
        <span class="hidden pointer-coarse:inline-block">{{ t().longPress }}</span>
      </div>
      <div t0ContextMenuContent class="w-48" [attr.dir]="dir()" [attr.data-lang]="lang()">
        <ng-container *t0PopupLazy>
          <div t0ContextMenuGroup>
            <ng-container t0ContextMenuSub>
              <div t0ContextMenuSubTrigger>{{ t().navigation }}</div>
              <div t0ContextMenuSubContent class="w-44" [attr.dir]="dir()" [attr.data-lang]="lang()">
                <div t0ContextMenuGroup>
                  <div t0ContextMenuItem value="back" shortcut="mod+[">
                    <svg lucideArrowLeft /> {{ t().back }} <span t0ContextMenuShortcut></span>
                  </div>
                  <div t0ContextMenuItem value="forward" shortcut="mod+]" disabled>
                    <svg lucideArrowRight /> {{ t().forward }} <span t0ContextMenuShortcut></span>
                  </div>
                  <div t0ContextMenuItem value="reload" shortcut="mod+r">
                    <svg lucideRotateCw /> {{ t().reload }} <span t0ContextMenuShortcut></span>
                  </div>
                </div>
              </div>
            </ng-container>
            <ng-container t0ContextMenuSub>
              <div t0ContextMenuSubTrigger>{{ t().moreTools }}</div>
              <div t0ContextMenuSubContent class="w-44" [attr.dir]="dir()" [attr.data-lang]="lang()">
                <div t0ContextMenuGroup>
                  <div t0ContextMenuItem value="save">{{ t().savePage }}</div>
                  <div t0ContextMenuItem value="shortcut">{{ t().createShortcut }}</div>
                  <div t0ContextMenuItem value="name">{{ t().nameWindow }}</div>
                </div>
                <div t0ContextMenuSeparator></div>
                <div t0ContextMenuGroup>
                  <div t0ContextMenuItem value="developer">{{ t().developerTools }}</div>
                </div>
                <div t0ContextMenuSeparator></div>
                <div t0ContextMenuGroup>
                  <div t0ContextMenuItem value="delete" variant="destructive" data-agent-confirm="Deletes the page">
                    {{ t().delete }}
                  </div>
                </div>
              </div>
            </ng-container>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuCheckboxItem value="bookmarks" defaultChecked>{{ t().showBookmarks }}</div>
            <div t0ContextMenuCheckboxItem value="urls">{{ t().showFullUrls }}</div>
          </div>
          <div t0ContextMenuSeparator></div>
          <div t0ContextMenuGroup>
            <div t0ContextMenuRadioGroup [(value)]="people">
              <div t0ContextMenuLabel>{{ t().people }}</div>
              <div t0ContextMenuRadioItem value="pedro">{{ t().pedro }}</div>
              <div t0ContextMenuRadioItem value="colm">{{ t().colm }}</div>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ContextMenuRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly lang = computed(() => (this.dir() === 'rtl' ? this.#translation.language() : null));
  protected readonly people = signal('pedro');
}
