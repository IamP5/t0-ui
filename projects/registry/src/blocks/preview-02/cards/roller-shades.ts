import { Component, computed, signal } from '@angular/core';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Slider } from '@/components/ui/slider/slider';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

const PRESETS = [
  { value: 'open', label: 'Open', position: 0 },
  { value: 'half', label: 'Half', position: 50 },
  { value: 'closed', label: 'Closed', position: 100 },
] as const;

type Preset = (typeof PRESETS)[number]['value'];

@Component({
  selector: 't0-roller-shades',
  imports: [Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Slider, ToggleGroup, ToggleGroupItem],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Living Room</div>
        <div t0CardDescription>Roller Shades</div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div class="flex h-32 flex-col overflow-hidden rounded-lg border bg-muted">
          <div class="bg-muted-foreground transition-all duration-300" [style.height.%]="position()[0]"></div>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-xs font-medium tracking-wider text-muted-foreground uppercase">Open</span>
          <div
            t0Slider
            aria-label="Shade position"
            [value]="position()"
            (valueChange)="setPosition($event)"
            [max]="100"
            class="flex-1"
          ></div>
          <span class="text-xs font-medium tracking-wider text-muted-foreground uppercase">Close</span>
        </div>
      </div>
      <div t0CardFooter>
        <div
          t0ToggleGroup
          aria-label="Shade presets"
          variant="outline"
          spacing="1"
          class="w-full"
          [value]="[preset()]"
          (beforeValueChange)="$event.value.length || $event.cancel()"
          (valueChange)="choosePreset($event[0])"
        >
          @for (option of presets; track option.value) {
            <button t0ToggleGroupItem [value]="option.value" class="flex-1">{{ option.label }}</button>
          }
        </div>
      </div>
    </div>
  `,
})
export class RollerShades {
  protected readonly presets = PRESETS;
  protected readonly position = signal<readonly number[]>([50]);
  protected readonly preset = computed<Preset>(() => {
    const position = this.position()[0] ?? 0;
    return position <= 10 ? 'open' : position >= 90 ? 'closed' : 'half';
  });

  protected setPosition(value: number | readonly number[]): void {
    this.position.set(typeof value === 'number' ? [value] : [...value]);
  }

  protected choosePreset(value: string | undefined): void {
    const preset = PRESETS.find((option) => option.value === value);
    if (preset) this.position.set([preset.position]);
  }
}
