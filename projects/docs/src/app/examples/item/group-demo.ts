import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Button } from '@/components/ui/button/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item/item';

const people = [
  { username: 'shadcn', avatar: 'https://github.com/shadcn.png', email: 'shadcn@vercel.com' },
  { username: 'maxleiter', avatar: 'https://github.com/maxleiter.png', email: 'maxleiter@vercel.com' },
  { username: 'evilrabbit', avatar: 'https://github.com/evilrabbit.png', email: 'evilrabbit@vercel.com' },
];

@Component({
  selector: 'docs-item-group-demo',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemMedia,
    ItemTitle,
    LucidePlus,
  ],
  template: `
    <div t0ItemGroup class="max-w-sm">
      @for (person of people; track person.username) {
        <div t0Item variant="outline" role="listitem">
          <div t0ItemMedia>
            <span t0Avatar>
              <img t0AvatarImage [src]="person.avatar" [alt]="person.username" class="grayscale" />
              <span t0AvatarFallback>{{ person.username.charAt(0) }}</span>
            </span>
          </div>
          <div t0ItemContent class="gap-1">
            <div t0ItemTitle>{{ person.username }}</div>
            <p t0ItemDescription>{{ person.email }}</p>
          </div>
          <div t0ItemActions>
            <button t0Button variant="ghost" size="icon" class="rounded-full" [attr.aria-label]="'Add ' + person.username">
              <svg lucidePlus />
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ItemGroupDemo {
  protected readonly people = people;
}
