import { Component, signal } from '@angular/core';
import { LucideMaximize, LucideMinimize } from '@lucide/angular';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-collapsible-settings-demo',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    Field,
    FieldGroup,
    FieldLabel,
    Input,
    LucideMaximize,
    LucideMinimize,
  ],
  template: `
    <div t0Card size="sm" class="mx-auto w-full max-w-xs">
      <div t0CardHeader>
        <div t0CardTitle>Radius</div>
        <div t0CardDescription>Set the corner radius of the element.</div>
      </div>
      <div t0CardContent>
        <div t0Collapsible [(open)]="open" class="flex items-start gap-2">
          <div t0FieldGroup class="grid w-full grid-cols-2 gap-2">
            <div t0Field>
              <label t0FieldLabel class="sr-only has-[>[data-slot=field]]:w-full">Top radius X</label>
              <input t0Input placeholder="0" defaultValue="0" />
            </div>
            <div t0Field>
              <label t0FieldLabel class="sr-only has-[>[data-slot=field]]:w-full">Top radius Y</label>
              <input t0Input placeholder="0" defaultValue="0" />
            </div>
            <div t0CollapsiblePanel class="col-span-full grid grid-cols-subgrid gap-2">
              <div t0Field>
                <label t0FieldLabel class="sr-only has-[>[data-slot=field]]:w-full">Bottom radius X</label>
                <input t0Input placeholder="0" defaultValue="0" />
              </div>
              <div t0Field>
                <label t0FieldLabel class="sr-only has-[>[data-slot=field]]:w-full">Bottom radius Y</label>
                <input t0Input placeholder="0" defaultValue="0" />
              </div>
            </div>
          </div>
          <button t0CollapsibleTrigger variant="outline" size="icon" aria-label="Separate corner radii">
            @if (open()) {
              <svg lucideMinimize />
            } @else {
              <svg lucideMaximize />
            }
          </button>
        </div>
      </div>
    </div>
  `,
})
export class CollapsibleSettingsDemo {
  protected readonly open = signal(false);
}
