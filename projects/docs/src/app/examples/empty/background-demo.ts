import { Component } from '@angular/core';
import { LucideBell, LucideRefreshCcw } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';

// Upstream draws tabler's IconBell. t0-ui draws lucide only, so this is lucide's glyph of the same name.
@Component({
  selector: 'docs-empty-background-demo',
  imports: [Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, LucideBell, LucideRefreshCcw],
  template: `
    <div t0Empty class="h-full bg-muted/30">
      <div t0EmptyHeader>
        <div t0EmptyMedia variant="icon">
          <svg lucideBell />
        </div>
        <div t0EmptyTitle>No Notifications</div>
        <div t0EmptyDescription class="max-w-xs text-pretty">
          You're all caught up. New notifications will appear here.
        </div>
      </div>
      <div t0EmptyContent>
        <button t0Button variant="outline">
          <svg lucideRefreshCcw data-icon="inline-start" />
          Refresh
        </button>
      </div>
    </div>
  `,
})
export class EmptyBackgroundDemo {}
