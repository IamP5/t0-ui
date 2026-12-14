import { Component } from '@angular/core';
import { Card, CardContent } from '@/components/ui/card/card';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { AutoSize } from '@/lib/auto-size';

@Component({
  selector: 'docs-tabs-auto-height-demo',
  imports: [AutoSize, Card, CardContent, Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div t0Card class="w-full max-w-sm">
      <div t0CardContent>
        <div t0Tabs defaultValue="summary" class="gap-4">
          <div t0TabsList aria-label="Order" class="w-full">
            @for (tab of tabs; track tab.value) {
              <button t0TabsTab [value]="tab.value">{{ tab.title }}</button>
            }
          </div>
          <div
            t0AutoSize
            class="motion-morph flow-root overflow-y-clip [--motion-duration:var(--motion-duration-moderate)] [--motion-ease:var(--motion-ease-standard)]"
          >
            <div>
              @for (tab of tabs; track tab.value) {
                <div t0TabsPanel [value]="tab.value">
                  <ul class="flex flex-col gap-2 text-muted-foreground">
                    @for (line of tab.lines; track line) {
                      <li>{{ line }}</li>
                    }
                  </ul>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TabsAutoHeightDemo {
  protected readonly tabs = [
    { value: 'summary', title: 'Summary', lines: ['Order 4189, placed on May 4.', 'Paid with a card that ends in 4242.'] },
    {
      value: 'items',
      title: 'Items',
      lines: ['2 linen shirts, size M.', '1 wool scarf, dark green.', '1 canvas bag with a leather strap.', '3 pairs of cotton socks.', '1 gift card for a friend.'],
    },
    { value: 'shipping', title: 'Shipping', lines: ['Arrives on Thursday.', 'Left with a neighbor when nobody is home.', 'Free returns for 30 days.'] },
  ];
}
