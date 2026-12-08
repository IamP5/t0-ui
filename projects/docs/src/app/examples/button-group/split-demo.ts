import { Component } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ButtonGroup, ButtonGroupSeparator } from '@/components/ui/button-group/button-group';

// Upstream draws a Tabler plus. The docs app ships Lucide only, whose plus is the same glyph.
@Component({
  selector: 'docs-button-group-split-demo',
  imports: [Button, ButtonGroup, ButtonGroupSeparator, LucidePlus],
  template: `
    <div t0ButtonGroup>
      <button t0Button variant="secondary">Button</button>
      <div t0ButtonGroupSeparator orientation="vertical"></div>
      <button t0Button size="icon" variant="secondary" aria-label="Add"><svg lucidePlus /></button>
    </div>
  `,
})
export class ButtonGroupSplitDemo {}
