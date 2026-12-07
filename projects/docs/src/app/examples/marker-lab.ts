import { Component } from '@angular/core';
import { LucideGitBranch, LucideSearch } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker/marker';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-marker-lab',
  imports: [ButtonPrimitive, LucideGitBranch, LucideSearch, Marker, MarkerContent, MarkerIcon, Spinner],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8">
      @for (variant of variants; track variant) {
        <div t0Marker [variant]="variant">
          <span t0MarkerIcon><svg lucideGitBranch /></span>
          <span t0MarkerContent>Icon and content, {{ variant }}</span>
        </div>

        <div t0Marker [variant]="variant">
          <span t0MarkerContent>Content only, {{ variant }}</span>
        </div>

        <div t0Marker role="status" [variant]="variant">
          <span t0MarkerIcon><svg t0Spinner /></span>
          <span t0MarkerContent>A status with a spinner, {{ variant }}</span>
        </div>

        <!-- As in shadcn, a separator's content is flex-none: one short line between two rules. -->
        <div t0Marker [variant]="variant">
          <span t0MarkerIcon><svg lucideSearch class="size-3" /></span>
          <span t0MarkerContent>
            @if (variant === 'separator') {
              A sized icon, separator
            } @else {
              A sized icon and long content that wraps onto a second line when the marker is narrow, {{ variant }}
            }
          </span>
        </div>

        <div t0Marker [variant]="variant">
          <span t0MarkerContent>
            Read the <a uiButton href="/components/marker">{{ variant }} content link</a>
          </span>
        </div>

        <a t0Marker uiButton href="/components/marker" [variant]="variant">
          <span t0MarkerIcon><svg lucideGitBranch /></span>
          <span t0MarkerContent>Open the {{ variant }} marker link</span>
        </a>
      }

      <p t0Marker class="text-foreground">
        <span t0MarkerContent>On a paragraph, with a user class</span>
      </p>
    </div>
  `,
})
export class MarkerLab {
  protected readonly variants = ['default', 'separator', 'border'] as const;
}
