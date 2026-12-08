import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-basic-demo',
  imports: [Avatar, AvatarFallback, AvatarImage],
  template: `
    <span t0Avatar>
      <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" class="grayscale" />
      <span t0AvatarFallback>CN</span>
    </span>
  `,
})
export class AvatarBasicDemo {}
