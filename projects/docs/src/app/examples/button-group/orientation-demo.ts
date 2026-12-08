import { Component } from '@angular/core';
import { LucideMinus, LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup } from '@/components/ui/button-group/button-group';

@Component({
  selector: 'docs-button-group-orientation-demo',
  imports: [Button, ButtonGroup, LucideMinus, LucidePlus],
  template: `
    <div t0ButtonGroup orientation="vertical" aria-label="Media controls" class="h-fit">
      <button t0Button variant="outline" size="icon" aria-label="Increase"><svg lucidePlus /></button>
      <button t0Button variant="outline" size="icon" aria-label="Decrease"><svg lucideMinus /></button>
    </div>
  `,
})
export class ButtonGroupOrientationDemo {}
