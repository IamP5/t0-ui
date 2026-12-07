import { Component } from '@angular/core';
import { Card, CardContent } from '@/components/ui/card/card';
import { Item, ItemActions, ItemGroup, ItemHeader, ItemSeparator, ItemTitle } from '@/components/ui/item/item';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 't0-shortcuts',
  imports: [Card, CardContent, Item, ItemActions, ItemGroup, ItemHeader, ItemSeparator, ItemTitle, Kbd],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div class="flex flex-col gap-3">
          <div class="text-sm font-medium">Shortcuts</div>
          <div t0ItemGroup class="gap-2 text-muted-foreground" data-size="xs">
            @for (shortcut of shortcuts; track shortcut.label; let first = $first) {
              @if (!first) {
                <div t0ItemSeparator></div>
              }
              <div t0Item variant="default" size="xs" class="border-0 px-0 py-0">
                <div t0ItemHeader>
                  <div t0ItemTitle class="font-normal">{{ shortcut.label }}</div>
                  <div t0ItemActions>
                    <div class="flex gap-1">
                      @for (key of shortcut.keys; track key) {
                        <kbd t0Kbd>{{ key }}</kbd>
                      }
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class Shortcuts {
  protected readonly shortcuts = [
    { label: 'Search', keys: ['⌘', 'K'] },
    { label: 'Quick Actions', keys: ['⌘', 'J'] },
    { label: 'New File', keys: ['⌘', 'N'] },
    { label: 'Save', keys: ['⌘', 'S'] },
    { label: 'Toggle Sidebar', keys: ['⌘', 'B'] },
  ];
}
