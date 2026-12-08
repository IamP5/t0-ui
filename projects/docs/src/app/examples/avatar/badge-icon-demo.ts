import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-badge-icon-demo',
  imports: [Avatar, AvatarBadge, AvatarFallback, AvatarImage, LucidePlus],
  template: `
    <span t0Avatar class="grayscale">
      <img t0AvatarImage src="https://github.com/pranathip.png" alt="@pranathip" />
      <span t0AvatarFallback>PP</span>
      <span t0AvatarBadge><svg lucidePlus /></span>
    </span>
  `,
})
export class AvatarBadgeIconDemo {}
