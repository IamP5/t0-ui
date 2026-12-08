import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Button } from '@/components/ui/button/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';

@Component({
  selector: 'docs-empty-avatar-group-demo',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
    Button,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucidePlus,
  ],
  template: `
    <div t0Empty>
      <div t0EmptyHeader>
        <div t0EmptyMedia>
          <div
            class="flex -space-x-2 *:data-[slot=avatar]:size-12 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background *:data-[slot=avatar]:grayscale"
          >
            <span t0Avatar>
              <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
              <span t0AvatarFallback>CN</span>
            </span>
            <span t0Avatar>
              <img t0AvatarImage src="https://github.com/maxleiter.png" alt="@maxleiter" />
              <span t0AvatarFallback>LR</span>
            </span>
            <span t0Avatar>
              <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@evilrabbit" />
              <span t0AvatarFallback>ER</span>
            </span>
          </div>
        </div>
        <div t0EmptyTitle>No Team Members</div>
        <div t0EmptyDescription>Invite your team to collaborate on this project.</div>
      </div>
      <div t0EmptyContent>
        <button t0Button size="sm">
          <svg lucidePlus />
          Invite Members
        </button>
      </div>
    </div>
  `,
})
export class EmptyAvatarGroupDemo {}
