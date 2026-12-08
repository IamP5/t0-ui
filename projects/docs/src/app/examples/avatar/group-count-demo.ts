import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-group-count-demo',
  imports: [Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage],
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
      <div t0AvatarGroupCount>+3</div>
    </div>
  `,
})
export class AvatarGroupCountDemo {}
