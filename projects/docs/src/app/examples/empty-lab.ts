import { Component } from '@angular/core';
import { LucideBell, LucideCloud, LucideInbox, LucideSearch } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';

@Component({
  selector: 'docs-empty-lab',
  imports: [
    Button,
    ButtonPrimitive,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucideBell,
    LucideCloud,
    LucideInbox,
    LucideSearch,
  ],
  template: `
    <div class="grid w-full items-start gap-6 sm:grid-cols-2">
      <div t0Empty>
        <div t0EmptyHeader>
          <div t0EmptyMedia variant="icon"><svg lucideInbox /></div>
          <div t0EmptyTitle>Icon media, no border</div>
          <div t0EmptyDescription>The icon variant draws a muted tile and sizes the icon.</div>
        </div>
      </div>

      <div t0Empty class="border">
        <div t0EmptyHeader>
          <div t0EmptyMedia><svg lucideCloud class="size-10" /></div>
          <div t0EmptyTitle>Default media, dashed border</div>
          <div t0EmptyDescription>The default variant draws no surface, so the icon sets its own size.</div>
        </div>
      </div>

      <div t0Empty class="border">
        <div t0EmptyHeader>
          <div t0EmptyMedia variant="icon"><svg lucideBell /></div>
          <div t0EmptyTitle>A link in the description</div>
          <div t0EmptyDescription>
            You are all caught up. <a uiButton href="/components/empty">Change notification settings</a>.
          </div>
        </div>
        <div t0EmptyContent>
          <button t0Button variant="outline" size="sm">Refresh notifications</button>
        </div>
      </div>

      <div t0Empty class="bg-muted/30">
        <div t0EmptyHeader>
          <div t0EmptyMedia variant="icon"><svg lucideSearch /></div>
          <div t0EmptyTitle>A row of actions on a tint</div>
          <div t0EmptyDescription>A class on the content turns the column of actions into a row.</div>
        </div>
        <div t0EmptyContent class="flex-row justify-center gap-2">
          <button t0Button>Clear search</button>
          <button t0Button variant="outline">Reset filters</button>
        </div>
      </div>

      <div t0Empty class="border">
        <div t0EmptyHeader>
          <div t0EmptyTitle>Title only</div>
        </div>
      </div>

      <div t0Empty class="border">
        <div t0EmptyHeader>
          <div t0EmptyDescription>Description only, with no media and no title.</div>
        </div>
        <div t0EmptyContent>
          <button t0Button variant="link" size="sm">Read the guide</button>
        </div>
      </div>
    </div>
  `,
})
export class EmptyLab {}
