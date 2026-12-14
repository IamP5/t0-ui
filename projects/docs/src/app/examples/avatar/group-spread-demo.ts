import { Component, signal } from '@angular/core';
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-group-spread-demo',
  imports: [Avatar, AvatarFallback, AvatarGroup, AvatarImage],
  template: `
    <div class="flex flex-col items-center gap-3">
      <!-- The padding is the room the avatars spread into, so the pointer stays on the group. -->
      <div
        t0AvatarGroup
        role="group"
        aria-label="Reviewers"
        class="px-4 [--spread:0px] hover:[--spread:0.625rem] has-focus-visible:[--spread:0.625rem]"
      >
        @for (person of people; track person.name; let i = $index, count = $count) {
          <button
            t0Avatar
            type="button"
            size="lg"
            class="motion-follow [--motion-x:calc(var(--spread)*var(--place))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:ring-primary! rtl:[--motion-x:calc(var(--spread)*var(--place)*-1)]"
            [style.--place]="i - (count - 1) / 2"
            [attr.aria-label]="person.name"
            [attr.aria-pressed]="chosen() === person.name"
            (click)="chosen.set(person.name)"
          >
            <img t0AvatarImage [src]="person.image" alt="" />
            <span t0AvatarFallback aria-hidden="true">{{ person.initials }}</span>
          </button>
        }
      </div>
      <p class="text-sm text-muted-foreground" aria-live="polite">{{ chosen() }}</p>
    </div>
  `,
})
export class AvatarGroupSpreadDemo {
  protected readonly people = [
    { name: 'shadcn', initials: 'CN', image: 'https://github.com/shadcn.png' },
    { name: 'maxleiter', initials: 'LR', image: 'https://github.com/maxleiter.png' },
    { name: 'evilrabbit', initials: 'ER', image: 'https://github.com/evilrabbit.png' },
    { name: 'pranathip', initials: 'PP', image: 'https://github.com/pranathip.png' },
  ];
  protected readonly chosen = signal(this.people[0]!.name);
}
