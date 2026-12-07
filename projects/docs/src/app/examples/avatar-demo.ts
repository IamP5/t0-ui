import { Component } from '@angular/core';
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-demo',
  imports: [Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage],
  template: `
    <div class="flex flex-row flex-wrap items-center gap-6 md:gap-12">
      <span t0Avatar>
        <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" class="grayscale" />
        <span t0AvatarFallback>CN</span>
      </span>
      <span t0Avatar>
        <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@evilrabbit" />
        <span t0AvatarFallback>ER</span>
        <span t0AvatarBadge class="bg-green-600 dark:bg-green-800"></span>
      </span>
      <div t0AvatarGroup class="grayscale">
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
        <div t0AvatarGroupCount>+3</div>
      </div>
    </div>
  `,
})
export class AvatarDemo {}
