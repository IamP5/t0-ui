import { Component } from '@angular/core';
import { LucideArrowUpRight, LucideFolderCode } from '@lucide/angular';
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
  selector: 'docs-empty-demo',
  imports: [
    Button,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucideArrowUpRight,
    LucideFolderCode,
  ],
  template: `
    <div t0Empty>
      <div t0EmptyHeader>
        <div t0EmptyMedia variant="icon">
          <svg lucideFolderCode />
        </div>
        <div t0EmptyTitle>No Projects Yet</div>
        <div t0EmptyDescription>
          You haven't created any projects yet. Get started by creating your first project.
        </div>
      </div>
      <div t0EmptyContent class="flex-row justify-center gap-2">
        <button t0Button>Create Project</button>
        <button t0Button variant="outline">Import Project</button>
      </div>
      <a t0Button variant="link" size="sm" href="#" class="text-muted-foreground">
        Learn More <svg lucideArrowUpRight />
      </a>
    </div>
  `,
})
export class EmptyDemo {}
