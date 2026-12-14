import { Component, signal } from '@angular/core';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxHighlight,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';
import { Flip, FlipItem } from '@/lib/flip';
import { Presence, presenceList } from '@/lib/presence';

@Component({
  selector: 'docs-combobox-animated-chips-demo',
  imports: [
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxHighlight,
    ComboboxItem,
    ComboboxList,
    Flip,
    FlipItem,
    Presence,
  ],
  template: `
    <ng-container t0Combobox multiple [autoHighlight]="true" [items]="labels" [(value)]="values">
      <div t0ComboboxChips t0Flip #chips class="w-full max-w-xs">
        @for (chip of chipRows(); track chip.item) {
          <span
            t0ComboboxChip
            class="motion-presence motion-fade motion-zoom"
            [value]="chip.item"
            [t0FlipItem]="chip.item"
            [t0Presence]="chip.present"
            [presenceEnter]="chip.added"
            (exited)="chip.done()"
          >{{ chip.item }}</span>
        }
        <input t0ComboboxChipsInput t0FlipItem="input" aria-label="Labels" />
      </div>
      <div t0ComboboxContent [anchor]="chips">
        <div t0ComboboxEmpty>No labels found.</div>
        <div t0ComboboxList>
          <span t0ComboboxHighlight></span>
          @for (label of labels; track label) {
            <div t0ComboboxItem [value]="label">{{ label }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class ComboboxAnimatedChipsDemo {
  protected readonly labels = ['Bug', 'Design', 'Docs', 'Feature', 'Performance', 'Question'];
  protected readonly values = signal<string[]>(['Bug', 'Docs']);
  protected readonly chipRows = presenceList(this.values, (value) => value);
}
