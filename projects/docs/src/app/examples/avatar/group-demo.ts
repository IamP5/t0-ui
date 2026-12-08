import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-group-demo',
  imports: [Avatar, AvatarFallback, AvatarGroup, AvatarImage],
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
    </div>
  `,
})
export class AvatarGroupDemo {}
