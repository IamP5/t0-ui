import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Resizable, ResizableHandle, ResizablePanel } from '@/components/ui/resizable/resizable';

@Component({
  selector: 'docs-resizable-lab',
  imports: [Button, Resizable, ResizableHandle, ResizablePanel],
  template: `
    <div class="flex max-w-md flex-col gap-6 text-sm">
      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">Horizontal, with a grip</span>
        <div t0Resizable class="h-24 rounded-lg border">
          <div t0ResizablePanel [defaultSize]="35" [minSize]="20" class="flex items-center justify-center">Files</div>
          <div t0ResizableHandle withHandle aria-label="Resize files"></div>
          <div t0ResizablePanel [minSize]="20" class="flex items-center justify-center">Editor</div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">Vertical, a plain line</span>
        <div t0Resizable orientation="vertical" class="h-40 rounded-lg border">
          <div t0ResizablePanel [defaultSize]="40" [minSize]="20" class="flex items-center justify-center">Inbox</div>
          <div t0ResizableHandle aria-label="Resize inbox"></div>
          <div t0ResizablePanel [minSize]="20" class="flex items-center justify-center">Message</div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">Vertical, with a grip</span>
        <div t0Resizable orientation="vertical" class="h-40 rounded-lg border">
          <div t0ResizablePanel [minSize]="20" class="flex items-center justify-center">Preview</div>
          <div t0ResizableHandle withHandle aria-label="Resize preview"></div>
          <div t0ResizablePanel [minSize]="20" class="flex items-center justify-center">Console</div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">Three panels, the first handle disabled</span>
        <div t0Resizable aria-label="Three panels" class="h-24 rounded-lg border">
          <div t0ResizablePanel [minSize]="15" class="flex items-center justify-center">Pinned</div>
          <div t0ResizableHandle disabled aria-label="Resize pinned"></div>
          <div t0ResizablePanel [minSize]="15" class="flex items-center justify-center">Notes</div>
          <div t0ResizableHandle withHandle aria-label="Resize notes"></div>
          <div t0ResizablePanel [minSize]="15" class="flex items-center justify-center">Detail</div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">A disabled group</span>
        <div t0Resizable disabled class="h-24 rounded-lg border">
          <div t0ResizablePanel class="flex items-center justify-center">Locked left</div>
          <div t0ResizableHandle withHandle aria-label="Resize locked"></div>
          <div t0ResizablePanel class="flex items-center justify-center">Locked right</div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">A collapsible sidebar. Press Enter on the handle</span>
        <div t0Resizable class="h-24 rounded-lg border">
          <div
            t0ResizablePanel
            [defaultSize]="30"
            [minSize]="20"
            collapsible
            class="flex items-center justify-center overflow-hidden"
          >
            Sidebar
          </div>
          <div t0ResizableHandle withHandle aria-label="Resize sidebar"></div>
          <div t0ResizablePanel [minSize]="40" class="flex items-center justify-center">Page</div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">Controlled, with a user class on the handle: {{ shown() }}</span>
        <div class="flex gap-2">
          <button t0Button variant="outline" size="sm" (action)="layout.set([50, 50])">Split evenly</button>
          <button t0Button variant="outline" size="sm" (action)="layout.set([30, 70])">Reset layout</button>
        </div>
        <div t0Resizable [(layout)]="layout" class="h-24 rounded-lg border">
          <div t0ResizablePanel [minSize]="20" class="flex items-center justify-center">Original</div>
          <div t0ResizableHandle withHandle aria-label="Resize original" class="bg-primary"></div>
          <div t0ResizablePanel [minSize]="20" class="flex items-center justify-center">Changes</div>
        </div>
      </div>
    </div>
  `,
})
export class ResizableLab {
  protected readonly layout = signal([30, 70]);
  protected readonly shown = () => this.layout().map(Math.round).join(' / ');
}
