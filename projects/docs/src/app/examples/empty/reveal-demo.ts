import { Component } from '@angular/core';
import { LucideFolderCode } from '@lucide/angular';
import { InView, Stagger, StaggerItem } from '@/lib/in-view';
import { Button } from '@/components/ui/button/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';

@Component({
  selector: 'docs-empty-reveal-demo',
  imports: [
    Button,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    InView,
    LucideFolderCode,
    Stagger,
    StaggerItem,
  ],
  template: `
    <div t0Empty t0Stagger>
      <div t0EmptyHeader>
        <div t0EmptyMedia variant="icon" t0StaggerItem t0InView class="motion-reveal">
          <svg lucideFolderCode />
        </div>
        <div t0EmptyTitle t0StaggerItem t0InView class="motion-reveal">No Projects Yet</div>
        <div t0EmptyDescription t0StaggerItem t0InView class="motion-reveal">Create your first project to see it here.</div>
      </div>
      <div t0EmptyContent t0StaggerItem t0InView class="motion-reveal">
        <button t0Button>Create Project</button>
      </div>
    </div>
  `,
})
export class EmptyRevealDemo {}
