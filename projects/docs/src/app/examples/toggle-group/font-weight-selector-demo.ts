import { Component, signal } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 'docs-toggle-group-font-weight-selector-demo',
  imports: [Field, FieldDescription, FieldLabel, ToggleGroup, ToggleGroupItem],
  template: `
    <div t0Field>
      <label t0FieldLabel>Font Weight</label>
      <div t0ToggleGroup [(value)]="fontWeight" [deselectable]="false" variant="outline" spacing="2" size="lg" aria-label="Font Weight">
        <button t0ToggleGroupItem value="light" aria-label="Light" class="flex size-16 flex-col items-center justify-center rounded-xl">
          <span class="text-2xl leading-none font-light">Aa</span>
          <span class="text-xs text-muted-foreground">Light</span>
        </button>
        <button t0ToggleGroupItem value="normal" aria-label="Normal" class="flex size-16 flex-col items-center justify-center rounded-xl">
          <span class="text-2xl leading-none font-normal">Aa</span>
          <span class="text-xs text-muted-foreground">Normal</span>
        </button>
        <button t0ToggleGroupItem value="medium" aria-label="Medium" class="flex size-16 flex-col items-center justify-center rounded-xl">
          <span class="text-2xl leading-none font-medium">Aa</span>
          <span class="text-xs text-muted-foreground">Medium</span>
        </button>
        <button t0ToggleGroupItem value="bold" aria-label="Bold" class="flex size-16 flex-col items-center justify-center rounded-xl">
          <span class="text-2xl leading-none font-bold">Aa</span>
          <span class="text-xs text-muted-foreground">Bold</span>
        </button>
      </div>
      <p t0FieldDescription>
        Use
        <code class="rounded-md bg-muted px-1 py-0.5 font-mono">font-{{ fontWeight()[0] }}</code>
        to set the font weight.
      </p>
    </div>
  `,
})
export class ToggleGroupFontWeightSelectorDemo {
  protected readonly fontWeight = signal(['normal']);
}
