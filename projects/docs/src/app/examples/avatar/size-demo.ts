import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-size-demo',
  imports: [Avatar, AvatarFallback, AvatarImage],
  template: `
    <div class="flex flex-wrap items-center gap-2 grayscale">
      <span t0Avatar size="sm">
        <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
        <span t0AvatarFallback>CN</span>
      </span>
      <span t0Avatar>
        <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
        <span t0AvatarFallback>CN</span>
      </span>
      <span t0Avatar size="lg">
        <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
        <span t0AvatarFallback>CN</span>
      </span>
    </div>
  `,
})
export class AvatarSizeDemo {}
