import { Component } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { PopupLazy } from '@/lib/popup';

const people = [
  { username: 'shadcn', avatar: 'https://github.com/shadcn.png', email: 'shadcn@vercel.com' },
  { username: 'maxleiter', avatar: 'https://github.com/maxleiter.png', email: 'maxleiter@vercel.com' },
  { username: 'evilrabbit', avatar: 'https://github.com/evilrabbit.png', email: 'evilrabbit@vercel.com' },
];

@Component({
  selector: 'docs-item-dropdown-demo',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Item,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemTitle,
    LucideChevronDown,
    Menu,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Select <svg lucideChevronDown /></button>
      <div t0MenuContent class="w-48" align="end">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            @for (person of people; track person.username) {
              <div t0MenuItem [value]="person.username">
                <div t0Item size="xs" class="w-full p-2">
                  <div t0ItemMedia>
                    <span t0Avatar class="size-[--spacing(6.5)]">
                      <img t0AvatarImage [src]="person.avatar" [alt]="person.username" class="grayscale" />
                      <span t0AvatarFallback>{{ person.username.charAt(0) }}</span>
                    </span>
                  </div>
                  <div t0ItemContent class="gap-0">
                    <div t0ItemTitle>{{ person.username }}</div>
                    <p t0ItemDescription class="leading-none">{{ person.email }}</p>
                  </div>
                </div>
              </div>
            }
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class ItemDropdownDemo {
  protected readonly people = people;
}
