import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Button } from '@/components/ui/button/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 'docs-item-avatar-demo',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemTitle,
    LucidePlus,
  ],
  template: `
    <div class="flex w-full max-w-lg flex-col gap-6">
      <div t0Item variant="outline">
        <div t0ItemMedia>
          <span t0Avatar class="size-10">
            <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@evilrabbit" />
            <span t0AvatarFallback>ER</span>
          </span>
        </div>
        <div t0ItemContent>
          <div t0ItemTitle>Evil Rabbit</div>
          <p t0ItemDescription>Last seen 5 months ago</p>
        </div>
        <div t0ItemActions>
          <button t0Button size="icon-sm" variant="outline" class="rounded-full" aria-label="Invite Evil Rabbit">
            <svg lucidePlus />
          </button>
        </div>
      </div>
      <div t0Item variant="outline">
        <div t0ItemMedia>
          <div
            class="flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background *:data-[slot=avatar]:grayscale"
          >
            <span t0Avatar class="hidden sm:flex">
              <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
              <span t0AvatarFallback>CN</span>
            </span>
            <span t0Avatar class="hidden sm:flex">
              <img t0AvatarImage src="https://github.com/maxleiter.png" alt="@maxleiter" />
              <span t0AvatarFallback>LR</span>
            </span>
            <span t0Avatar>
              <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@evilrabbit" />
              <span t0AvatarFallback>ER</span>
            </span>
          </div>
        </div>
        <div t0ItemContent>
          <div t0ItemTitle>No Team Members</div>
          <p t0ItemDescription>Invite your team to collaborate on this project.</p>
        </div>
        <div t0ItemActions>
          <button t0Button size="sm" variant="outline" aria-label="Invite your team">Invite</button>
        </div>
      </div>
    </div>
  `,
})
export class ItemAvatarDemo {}
