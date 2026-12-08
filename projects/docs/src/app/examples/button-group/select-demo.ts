import { Component, signal } from '@angular/core';
import { LucideArrowRight } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';
import { Input } from '@/components/ui/input/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger } from '@/components/ui/select/select';

@Component({
  selector: 'docs-button-group-select-demo',
  imports: [Button, ButtonGroup, Input, LucideArrowRight, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger],
  template: `
    <div t0ButtonGroup>
      <div t0ButtonGroup>
        <ng-container t0Select [(value)]="currency">
          <button t0SelectTrigger class="font-mono" aria-label="Currency">{{ currency() }}</button>
          <div t0SelectContent [alignItemWithTrigger]="false" align="start">
            <div t0SelectGroup>
              @for (item of currencies; track item.value) {
                <div t0SelectItem [value]="item.value" [label]="item.label">
                  {{ item.value }} <span class="text-muted-foreground">{{ item.label }}</span>
                </div>
              }
            </div>
          </div>
        </ng-container>
        <input t0Input aria-label="Amount" placeholder="10.00" pattern="[0-9]*" />
      </div>
      <div t0ButtonGroup>
        <button t0Button aria-label="Send" size="icon" variant="outline"><svg lucideArrowRight /></button>
      </div>
    </div>
  `,
})
export class ButtonGroupSelectDemo {
  protected readonly currency = signal<string | null>('$');
  protected readonly currencies = [
    { label: 'US Dollar', value: '$' },
    { label: 'Euro', value: '€' },
    { label: 'British Pound', value: '£' },
  ];
}
