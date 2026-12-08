import { Component, signal } from '@angular/core';
import { LucideCreditCard, LucideSettings, LucideUser } from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  open: string;
  account: string;
  profile: string;
  billing: string;
  settings: string;
  logout: string;
  team: string;
  inviteUsers: string;
  email: string;
  message: string;
  more: string;
  calendar: string;
  chat: string;
  webhook: string;
  advanced: string;
  newTeam: string;
  view: string;
  statusBar: string;
  activityBar: string;
  panel: string;
  position: string;
  top: string;
  bottom: string;
  right: string;
  left: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      open: 'Open',
      account: 'Account',
      profile: 'Profile',
      billing: 'Billing',
      settings: 'Settings',
      logout: 'Log out',
      team: 'Team',
      inviteUsers: 'Invite users',
      email: 'Email',
      message: 'Message',
      more: 'More',
      calendar: 'Calendar',
      chat: 'Chat',
      webhook: 'Webhook',
      advanced: 'Advanced...',
      newTeam: 'New Team',
      view: 'View',
      statusBar: 'Status Bar',
      activityBar: 'Activity Bar',
      panel: 'Panel',
      position: 'Position',
      top: 'Top',
      bottom: 'Bottom',
      right: 'Right',
      left: 'Left',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      open: 'افتح القائمة',
      account: 'الحساب',
      profile: 'الملف الشخصي',
      billing: 'الفوترة',
      settings: 'الإعدادات',
      logout: 'تسجيل الخروج',
      team: 'الفريق',
      inviteUsers: 'دعوة المستخدمين',
      email: 'البريد الإلكتروني',
      message: 'رسالة',
      more: 'المزيد',
      calendar: 'تقويم',
      chat: 'دردشة',
      webhook: 'خطاف ويب',
      advanced: 'متقدم...',
      newTeam: 'فريق جديد',
      view: 'عرض',
      statusBar: 'شريط الحالة',
      activityBar: 'شريط النشاط',
      panel: 'اللوحة',
      position: 'الموضع',
      top: 'أعلى',
      bottom: 'أسفل',
      right: 'يمين',
      left: 'يسار',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      open: 'פתח תפריט',
      account: 'חשבון',
      profile: 'פרופיל',
      billing: 'חיוב',
      settings: 'הגדרות',
      logout: 'התנתק',
      team: 'הצוות',
      inviteUsers: 'הזמן משתמשים',
      email: 'אימייל',
      message: 'הודעה',
      more: 'עוד',
      calendar: 'יומן',
      chat: "צ'אט",
      webhook: 'Webhook',
      advanced: 'מתקדם...',
      newTeam: 'צוות חדש',
      view: 'תצוגה',
      statusBar: 'שורת סטטוס',
      activityBar: 'שורת פעילות',
      panel: 'לוח',
      position: 'מיקום',
      top: 'למעלה',
      bottom: 'למטה',
      right: 'ימין',
      left: 'שמאל',
    },
  },
};

@Component({
  selector: 'docs-dropdown-menu-rtl-demo',
  imports: [
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuShortcut,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
    LucideCreditCard,
    LucideSettings,
    LucideUser,
  ],
  template: `
    <div [attr.dir]="dir()">
      <ng-container t0Menu>
        <button t0MenuTrigger variant="outline">{{ t().open }}</button>
        <div t0MenuContent class="w-36" [attr.data-lang]="dir() === 'rtl' ? language() : null">
          <ng-container *t0PopupLazy>
            <div t0MenuGroup>
              <ng-container t0MenuSub>
                <div t0MenuSubTrigger>{{ t().account }}</div>
                <div t0MenuSubContent>
                  <div t0MenuGroup>
                    <div t0MenuItem value="profile"><svg lucideUser /> {{ t().profile }}</div>
                    <div t0MenuItem value="billing"><svg lucideCreditCard /> {{ t().billing }}</div>
                    <div t0MenuItem value="settings"><svg lucideSettings /> {{ t().settings }}</div>
                  </div>
                </div>
              </ng-container>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuGroup>
              <div t0MenuGroupLabel>{{ t().team }}</div>
              <div t0MenuItem value="team">{{ t().team }}</div>
              <ng-container t0MenuSub>
                <div t0MenuSubTrigger>{{ t().inviteUsers }}</div>
                <div t0MenuSubContent>
                  <div t0MenuItem value="email">{{ t().email }}</div>
                  <div t0MenuItem value="message">{{ t().message }}</div>
                  <ng-container t0MenuSub>
                    <div t0MenuSubTrigger>{{ t().more }}</div>
                    <div t0MenuSubContent>
                      <div t0MenuItem value="calendar">{{ t().calendar }}</div>
                      <div t0MenuItem value="chat">{{ t().chat }}</div>
                      <div t0MenuSeparator></div>
                      <div t0MenuItem value="webhook">{{ t().webhook }}</div>
                    </div>
                  </ng-container>
                  <div t0MenuSeparator></div>
                  <div t0MenuItem value="advanced">{{ t().advanced }}</div>
                </div>
              </ng-container>
              <div t0MenuItem value="new-team" shortcut="mod+t">{{ t().newTeam }} <span t0MenuShortcut></span></div>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuGroup>
              <div t0MenuGroupLabel>{{ t().view }}</div>
              <div t0MenuCheckboxItem value="status-bar" [(checked)]="showStatusBar">{{ t().statusBar }}</div>
              <div t0MenuCheckboxItem value="activity-bar" [(checked)]="showActivityBar">{{ t().activityBar }}</div>
              <div t0MenuCheckboxItem value="panel" [(checked)]="showPanel">{{ t().panel }}</div>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuRadioGroup [(value)]="position">
              <div t0MenuGroupLabel>{{ t().position }}</div>
              <div t0MenuRadioItem value="top">{{ t().top }}</div>
              <div t0MenuRadioItem value="bottom">{{ t().bottom }}</div>
              <div t0MenuRadioItem value="right">{{ t().right }}</div>
              <div t0MenuRadioItem value="left">{{ t().left }}</div>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuGroup>
              <div t0MenuItem value="log-out" variant="destructive" data-agent-confirm="Signs you out of your account">{{ t().logout }}</div>
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class DropdownMenuRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
  protected readonly showStatusBar = signal(true);
  protected readonly showActivityBar = signal(false);
  protected readonly showPanel = signal(false);
  protected readonly position = signal('bottom');
}
