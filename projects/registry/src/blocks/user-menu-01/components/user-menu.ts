import { Component, computed, input, output } from '@angular/core';
import { LucideCreditCard, LucideLogOut, LucideSettings, LucideUser } from '@lucide/angular';
import { cva } from 'class-variance-authority';
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Badge } from '@/components/ui/badge/badge';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuHighlight,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';

export type UserStatus = 'available' | 'busy' | 'away';

export interface User {
  readonly name: string;
  readonly email: string;
  readonly plan: string;
  /** The address of a picture. Without one the avatar shows the initials. */
  readonly avatar?: string;
}

// Each mark has a shape of its own, so it can be read without its color: a disc, a disc with a bar and a ring.
const statusMark = cva('', {
  variants: {
    status: {
      available: 'bg-green-600 dark:bg-green-500',
      busy: 'bg-red-600 before:h-0.5 before:w-1.5 before:rounded-full before:bg-white',
      away: 'border-2 border-amber-500 bg-popover',
    },
  },
});

const STATUSES: readonly { value: UserStatus; label: string }[] = [
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'away', label: 'Away' },
];

@Component({
  selector: 't0-user-menu',
  imports: [
    Avatar,
    AvatarBadge,
    AvatarFallback,
    AvatarImage,
    Badge,
    LucideCreditCard,
    LucideLogOut,
    LucideSettings,
    LucideUser,
    Menu,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuHighlight,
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
  host: { class: 'inline-flex' },
  template: `
    <ng-container t0Menu presentation="auto">
      <button t0MenuTrigger variant="ghost" size="icon" [class]="trigger" [attr.aria-label]="'Account of ' + user().name + ', ' + current().label">
        <span t0Avatar>
          @if (user().avatar; as src) {
            <img t0AvatarImage [src]="src" alt="" />
          }
          <span t0AvatarFallback>{{ initials() }}</span>
          <span t0AvatarBadge [class]="mark({ status: status() })"></span>
        </span>
      </button>
      <div t0MenuContent align="end" class="w-60">
        <ng-container *t0PopupLazy>
          <span t0MenuHighlight></span>
          <div t0MenuGroup>
            <div t0MenuGroupLabel class="flex items-center gap-2 font-normal">
              <div class="grid min-w-0 flex-1 text-sm leading-tight">
                <span class="truncate font-medium text-popover-foreground">{{ user().name }}</span>
                <span class="truncate text-xs tracking-normal normal-case">{{ user().email }}</span>
              </div>
              <span t0Badge variant="secondary">{{ user().plan }}</span>
            </div>
            <div t0MenuSeparator></div>
            <div t0MenuItem value="profile"><svg lucideUser /> Profile</div>
            <div t0MenuItem value="billing"><svg lucideCreditCard /> Billing</div>
            <div t0MenuItem value="settings"><svg lucideSettings /> Settings</div>
          </div>
          <div t0MenuSeparator></div>
          <ng-container t0MenuSub>
            <div t0MenuSubTrigger>
              <span class="flex size-4 items-center justify-center">
                <span class="flex size-2.5 items-center justify-center rounded-full" [class]="mark({ status: status() })"></span>
              </span>
              Status: {{ current().label }}
            </div>
            <div t0MenuSubContent class="w-40">
              <span t0MenuHighlight></span>
              <div t0MenuRadioGroup name="status" [value]="status()" (valueChange)="statusChange.emit($any($event))">
                @for (option of statuses; track option.value) {
                  <div t0MenuRadioItem [value]="option.value">
                    <span class="flex size-2.5 items-center justify-center rounded-full" [class]="mark({ status: option.value })"></span>
                    {{ option.label }}
                  </div>
                }
              </div>
            </div>
          </ng-container>
          <div t0MenuSeparator></div>
          <div t0MenuItem value="log-out"><svg lucideLogOut /> Log out</div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class UserMenu {
  readonly user = input.required<User>();
  readonly status = input.required<UserStatus>();
  readonly statusChange = output<UserStatus>();

  // As large as the avatar, which covers it, so hover, the open menu and focus draw a ring around both.
  protected readonly trigger =
    'size-8 rounded-full border-0 p-0 hover:ring-4 hover:ring-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-expanded:ring-4 aria-expanded:ring-muted aria-expanded:ring-offset-0';
  protected readonly mark = statusMark;
  protected readonly statuses = STATUSES;
  protected readonly current = computed(() => STATUSES.find(({ value }) => value === this.status())!);
  protected readonly initials = computed(() =>
    this.user()
      .name.split(' ')
      .slice(0, 2)
      .map((word) => word[0])
      .join(''),
  );
}
