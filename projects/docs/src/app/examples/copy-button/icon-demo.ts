import { Component } from '@angular/core';
import { CopyButton } from '@/components/ui/copy-button/copy-button';

@Component({
  selector: 'docs-copy-button-icon-demo',
  imports: [CopyButton],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-2 text-sm">
      @for (row of rows; track row.name) {
        <div class="flex items-center justify-between gap-4">
          <span class="text-muted-foreground">{{ row.name }}</span>
          <span class="flex min-w-0 items-center gap-1">
            <code class="truncate font-mono">{{ row.value }}</code>
            <button t0CopyButton variant="ghost" size="icon-sm" [value]="row.value" [aria-label]="'Copy the ' + row.name"></button>
          </span>
        </div>
      }
    </div>
  `,
})
export class CopyButtonIconDemo {
  protected readonly rows = [
    { name: 'project ID', value: 'prj_4Qd8mT1x' },
    { name: 'region', value: 'eu-central-1' },
    { name: 'commit', value: 'a41f09c' },
  ];
}
