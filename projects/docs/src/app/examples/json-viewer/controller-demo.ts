import { Component } from '@angular/core';
import { createTreeController } from '@ui-sdk/angular/tree';
import { Button } from '@/components/ui/button/button';
import { JsonViewer } from '@/components/ui/json-viewer/json-viewer';

@Component({
  selector: 'docs-json-viewer-controller-demo',
  imports: [Button, JsonViewer],
  template: `
    <div class="flex w-full max-w-md flex-col gap-4">
      <div class="flex gap-2">
        <button t0Button variant="outline" size="sm" (click)="controller.expandAll()">Expand all</button>
        <button t0Button variant="outline" size="sm" (click)="controller.collapseAll()">Collapse all</button>
      </div>
      <div t0JsonViewer aria-label="Package" name="package" [value]="manifest" [controller]="controller"></div>
    </div>
  `,
})
export class JsonViewerControllerDemo {
  protected readonly controller = createTreeController();

  protected readonly manifest = {
    name: 'shop',
    private: true,
    scripts: { start: 'ng serve', build: 'ng build', test: 'ng test' },
    dependencies: { '@angular/core': '22.3.0', '@ui-sdk/angular': '0.1.0' },
  };
}
