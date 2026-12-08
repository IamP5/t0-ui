import { Component } from '@angular/core';
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-badge-demo',
  imports: [Avatar, AvatarBadge, AvatarFallback, AvatarImage],
  template: `
    <span t0Avatar>
      <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
      <span t0AvatarFallback>CN</span>
      <span t0AvatarBadge class="bg-green-600 dark:bg-green-800"></span>
    </span>
  `,
})
export class AvatarBadgeDemo {}
