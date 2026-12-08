import { Component } from '@angular/core';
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
  selector: 'docs-empty-avatar-demo',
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
  ],
  template: `
    <div t0Empty>
      <div t0EmptyHeader>
        <div t0EmptyMedia variant="default">
          <span t0Avatar class="size-12">
            <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" class="grayscale" />
            <span t0AvatarFallback>LR</span>
          </span>
        </div>
        <div t0EmptyTitle>User Offline</div>
        <div t0EmptyDescription>
          This user is currently offline. You can leave a message to notify them or try again later.
        </div>
      </div>
      <div t0EmptyContent>
        <button t0Button size="sm">Leave Message</button>
      </div>
    </div>
  `,
})
export class EmptyAvatarDemo {}
