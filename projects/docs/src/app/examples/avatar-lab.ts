import { Component, signal } from '@angular/core';
import { LucideCheck, LucidePlus } from '@lucide/angular';
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from '@/components/ui/avatar/avatar';

@Component({
  selector: 'docs-avatar-lab',
  imports: [Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, LucideCheck, LucidePlus],
  template: `
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center gap-4">
        @for (size of sizes; track size) {
          <span t0Avatar [size]="size">
            <img t0AvatarImage src="https://github.com/shadcn.png" [alt]="'Photo ' + size" />
            <span t0AvatarFallback>CN</span>
          </span>
        }
      </div>
      <div class="flex flex-wrap items-center gap-4">
        @for (size of sizes; track size) {
          <span t0Avatar [size]="size" role="img" [attr.aria-label]="'Initials ' + size">
            <span t0AvatarFallback aria-hidden="true">AL</span>
          </span>
        }
      </div>
      <div class="flex flex-wrap items-center gap-4">
        @for (size of sizes; track size) {
          <span t0Avatar [size]="size">
            <img t0AvatarImage src="https://github.com/evilrabbit.png" [alt]="'Online ' + size" />
            <span t0AvatarFallback>ER</span>
            <span t0AvatarBadge></span>
          </span>
        }
        @for (size of sizes; track size) {
          <span t0Avatar [size]="size">
            <img t0AvatarImage src="https://github.com/maxleiter.png" [alt]="'Verified ' + size" />
            <span t0AvatarFallback>LR</span>
            <span t0AvatarBadge><svg lucideCheck /></span>
          </span>
        }
      </div>
      @for (size of sizes; track size) {
        <div t0AvatarGroup>
          <span t0Avatar [size]="size">
            <img t0AvatarImage src="https://github.com/shadcn.png" [alt]="'Team ' + size + ' first'" />
            <span t0AvatarFallback>CN</span>
          </span>
          <span t0Avatar [size]="size">
            <img t0AvatarImage src="https://github.com/maxleiter.png" [alt]="'Team ' + size + ' second'" />
            <span t0AvatarFallback>LR</span>
          </span>
          <span t0Avatar [size]="size" role="img" [attr.aria-label]="'Team ' + size + ' third'">
            <span t0AvatarFallback aria-hidden="true">ER</span>
          </span>
          <div t0AvatarGroupCount>+3</div>
        </div>
      }
      <div t0AvatarGroup>
        <span t0Avatar>
          <img t0AvatarImage src="https://github.com/shadcn.png" alt="Invited member" />
          <span t0AvatarFallback>CN</span>
        </span>
        <div t0AvatarGroupCount><svg lucidePlus /></div>
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <button t0Avatar type="button" aria-label="Open profile" (click)="opened.set(opened() + 1)">
          <img t0AvatarImage src="https://github.com/shadcn.png" alt="" />
          <span t0AvatarFallback aria-hidden="true">CN</span>
        </button>
        <span class="text-sm text-muted-foreground">Opened {{ opened() }} times</span>
        <span t0Avatar>
          <img t0AvatarImage src="https://github.com/maxleiter.png" alt="Delayed fallback" />
          <span t0AvatarFallback [delay]="600">LR</span>
        </span>
        <span t0Avatar #broken="t0Avatar" (loadingStatusChange)="status.set($event)">
          <img t0AvatarImage src="data:image/png;base64,AAAA" alt="Broken image" />
          <span t0AvatarFallback>{{ broken.state().loadingStatus === 'error' ? '?' : 'BI' }}</span>
        </span>
        <span class="text-sm text-muted-foreground">Status: {{ status() }}</span>
        <span t0Avatar class="size-12 rounded-lg after:rounded-lg">
          <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="Square photo" class="rounded-lg" />
          <span t0AvatarFallback class="rounded-lg bg-primary text-primary-foreground">ER</span>
        </span>
      </div>
    </div>
  `,
})
export class AvatarLab {
  protected readonly sizes = ['sm', 'default', 'lg'] as const;
  protected readonly opened = signal(0);
  protected readonly status = signal('loading');
}
