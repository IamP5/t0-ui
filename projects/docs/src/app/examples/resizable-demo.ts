import { Component } from '@angular/core';
import { Resizable, ResizableHandle, ResizablePanel } from '@/components/ui/resizable/resizable';

@Component({
  selector: 'docs-resizable-demo',
  imports: [Resizable, ResizableHandle, ResizablePanel],
  template: `
    <div t0Resizable orientation="horizontal" class="max-w-sm rounded-lg border">
      <div t0ResizablePanel defaultSize="50%">
        <div class="flex h-[200px] items-center justify-center p-6">
          <span class="font-semibold">One</span>
        </div>
      </div>
      <div t0ResizableHandle withHandle aria-label="Resize One"></div>
      <div t0ResizablePanel defaultSize="50%">
        <div t0Resizable orientation="vertical">
          <div t0ResizablePanel defaultSize="25%">
            <div class="flex h-full items-center justify-center p-6">
              <span class="font-semibold">Two</span>
            </div>
          </div>
          <div t0ResizableHandle withHandle aria-label="Resize Two"></div>
          <div t0ResizablePanel defaultSize="75%">
            <div class="flex h-full items-center justify-center p-6">
              <span class="font-semibold">Three</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ResizableDemo {}
