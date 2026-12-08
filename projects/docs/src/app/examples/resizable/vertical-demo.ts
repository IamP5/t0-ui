import { Component } from '@angular/core';
import { Resizable, ResizableHandle, ResizablePanel } from '@/components/ui/resizable/resizable';

@Component({
  selector: 'docs-resizable-vertical-demo',
  imports: [Resizable, ResizableHandle, ResizablePanel],
  template: `
    <div t0Resizable orientation="vertical" class="min-h-[200px] max-w-sm rounded-lg border">
      <div t0ResizablePanel defaultSize="25%">
        <div class="flex h-full items-center justify-center p-6">
          <span class="font-semibold">Header</span>
        </div>
      </div>
      <div t0ResizableHandle aria-label="Resize Header"></div>
      <div t0ResizablePanel defaultSize="75%">
        <div class="flex h-full items-center justify-center p-6">
          <span class="font-semibold">Content</span>
        </div>
      </div>
    </div>
  `,
})
export class ResizableVerticalDemo {}
