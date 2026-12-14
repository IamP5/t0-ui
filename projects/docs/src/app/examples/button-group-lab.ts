import { Component } from '@angular/core';
import { LucideArrowRight, LucideMinus, LucidePlus, LucideSearch } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup, ButtonGroupIndicator, ButtonGroupSeparator, ButtonGroupText } from '@/components/ui/button-group/button-group';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-button-group-lab',
  imports: [
    Button,
    ButtonGroup,
    ButtonGroupIndicator,
    ButtonGroupSeparator,
    ButtonGroupText,
    Input,
    LucideArrowRight,
    LucideMinus,
    LucidePlus,
    LucideSearch,
  ],
  template: `
    <div class="flex flex-col items-start gap-6">
      @for (size of sizes; track size) {
        <div t0ButtonGroup orientation="horizontal">
          <button t0Button variant="outline" [size]="size">Small {{ size }}</button>
          <button t0Button variant="outline" [size]="size">Button {{ size }}</button>
          <button t0Button variant="outline" [size]="size">Group {{ size }}</button>
        </div>
      }

      <div t0ButtonGroup orientation="vertical" class="h-fit">
        <button t0Button variant="outline" size="icon" aria-label="Increase"><svg lucidePlus /></button>
        <button t0Button variant="outline" size="icon" aria-label="Decrease"><svg lucideMinus /></button>
      </div>

      <div t0ButtonGroup>
        <button t0Button variant="secondary" size="sm">Copy</button>
        <div t0ButtonGroupSeparator orientation="vertical"></div>
        <button t0Button variant="secondary" size="sm">Paste</button>
      </div>

      <div t0ButtonGroup orientation="vertical">
        <button t0Button variant="secondary" size="sm">Cut</button>
        <div t0ButtonGroupSeparator></div>
        <button t0Button variant="secondary" size="sm">Duplicate</button>
      </div>

      <div t0ButtonGroup>
        <span t0ButtonGroupText>https://</span>
        <input t0Input aria-label="Website" placeholder="example.com" />
        <button t0Button variant="outline" size="icon" aria-label="Search"><svg lucideSearch /></button>
      </div>

      <div t0ButtonGroup>
        <label t0ButtonGroupText for="button-group-lab-amount">Amount</label>
        <input t0Input id="button-group-lab-amount" placeholder="0.00" />
        <span t0ButtonGroupText>USD</span>
      </div>

      <div t0ButtonGroup>
        <div t0ButtonGroup>
          <button t0Button variant="outline" size="sm">1</button>
          <button t0Button variant="outline" size="sm">2</button>
          <button t0Button variant="outline" size="sm">3</button>
        </div>
        <div t0ButtonGroup>
          <button t0Button variant="outline" size="icon-sm" aria-label="Next"><svg lucideArrowRight /></button>
        </div>
      </div>

      @for (orientation of orientations; track orientation) {
        <div t0ButtonGroup [orientation]="orientation" [attr.aria-label]="orientation + ' tools'">
          <span t0ButtonGroupIndicator></span>
          <button t0Button variant="ghost" size="sm">Zoom {{ orientation }}</button>
          <button t0Button variant="ghost" size="sm">Crop {{ orientation }}</button>
          <button t0Button variant="ghost" size="sm" disabled>Rotate {{ orientation }}</button>
        </div>
      }
    </div>
  `,
})
export class ButtonGroupLab {
  protected readonly orientations = ['horizontal', 'vertical'] as const;
  protected readonly sizes = ['sm', 'default', 'lg'] as const;
}
