import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-group-count-icon-demo',
  imports: [Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, LucidePlus],
  template: `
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
      <div t0AvatarGroupCount><svg lucidePlus /></div>
    </div>
  `,
})
export class AvatarGroupCountIconDemo {}
