import { Component } from '@angular/core';
import { LucideFileText } from '@lucide/angular';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 't0-file-list',
  imports: [Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle, LucideFileText],
  template: `
    <div t0ItemGroup aria-label="Files">
      @for (file of files; track file.name) {
        <div t0Item variant="outline" size="sm" role="listitem">
          <div t0ItemMedia variant="icon"><svg lucideFileText /></div>
          <div t0ItemContent>
            <div t0ItemTitle>{{ file.name }}</div>
            <p t0ItemDescription>{{ file.size }}, changed on {{ file.changed }}</p>
          </div>
        </div>
      }
    </div>
  `,
})
export class FileList {
  protected readonly files = [
    { name: 'Checkout flows.fig', size: '18.4 MB', changed: 'September 20' },
    { name: 'Payments API.md', size: '96 KB', changed: 'September 16' },
    { name: 'Usability findings.pdf', size: '2.1 MB', changed: 'September 13' },
  ];
}
