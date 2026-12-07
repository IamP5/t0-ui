import { Component, signal } from '@angular/core';
import { LucideDynamicIcon, LucideSun, LucideThermometer, LucideTimer, LucideVolume2 } from '@lucide/angular';
import type { ToggleGroupValueChange } from '@ui-sdk/angular/toggle';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Item, ItemActions, ItemContent, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { Slider } from '@/components/ui/slider/slider';
import { Switch } from '@/components/ui/switch/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

type Level = 'brightness' | 'colorTemp' | 'volume' | 'fade';
type Levels = Record<Level, readonly number[]>;

const SCENES = {
  cooking: { brightness: [90], colorTemp: [70], volume: [30], fade: [0] },
  dining: { brightness: [50], colorTemp: [40], volume: [20], fade: [60] },
  nightlight: { brightness: [15], colorTemp: [20], volume: [0], fade: [80] },
  focus: { brightness: [100], colorTemp: [85], volume: [0], fade: [0] },
} as const satisfies Record<string, Levels>;

type Scene = keyof typeof SCENES;

const SCENE_OPTIONS: readonly { value: Scene; label: string }[] = [
  { value: 'cooking', label: 'Cooking' },
  { value: 'dining', label: 'Dining' },
  { value: 'nightlight', label: 'Nightlight' },
  { value: 'focus', label: 'Focus' },
];

const LEVELS = [
  { key: 'brightness', title: 'Brightness', icon: LucideSun },
  { key: 'colorTemp', title: 'Color Temp', icon: LucideThermometer },
  { key: 'volume', title: 'Volume', icon: LucideVolume2 },
  { key: 'fade', title: 'Fade', icon: LucideTimer },
] as const satisfies readonly { key: Level; title: string; icon: unknown }[];

const isScene = (value: string): value is Scene => value in SCENES;

@Component({
  selector: 't0-kitchen-island',
  imports: [
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Item,
    ItemActions,
    ItemContent,
    ItemGroup,
    ItemMedia,
    ItemTitle,
    LucideDynamicIcon,
    Slider,
    Switch,
    ToggleGroup,
    ToggleGroupItem,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Kitchen Island</div>
        <div t0CardDescription>Hue Color Ambient</div>
        <div t0CardAction>
          <button t0Switch aria-label="Kitchen Island" [checked]="enabled()" (checkedChange)="enabled.set($event)"></button>
        </div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div class="flex flex-col gap-2">
          <div
            t0ToggleGroup
            aria-label="Scenes"
            variant="outline"
            spacing="1"
            class="flex-wrap"
            [value]="[scene()]"
            (beforeValueChange)="fallBackToCooking($event)"
            (valueChange)="chooseScene($event[0])"
          >
            @for (option of scenes; track option.value) {
              <button t0ToggleGroupItem [value]="option.value" [disabled]="!enabled()">{{ option.label }}</button>
            }
          </div>
        </div>
        <div t0ItemGroup>
          @for (level of levelRows; track level.key) {
            <div t0Item size="sm" variant="outline" role="listitem">
              <div t0ItemMedia variant="icon">
                <svg [lucideIcon]="level.icon" />
              </div>
              <div t0ItemContent class="flex-row items-center gap-3">
                <div t0ItemTitle class="shrink-0">{{ level.title }}</div>
              </div>
              <div t0ItemActions class="flex-1">
                <div
                  t0Slider
                  [aria-label]="level.title"
                  [value]="levels()[level.key]"
                  (valueChange)="setLevel(level.key, $event)"
                  [max]="100"
                  [disabled]="!enabled()"
                  [class]="level.key === 'brightness' ? 'w-full' : ''"
                ></div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class KitchenIsland {
  protected readonly scenes = SCENE_OPTIONS;
  protected readonly levelRows = LEVELS;
  protected readonly enabled = signal(true);
  protected readonly scene = signal<Scene>('cooking');
  protected readonly levels = signal<Levels>(SCENES.cooking);

  // A controlled group must take the value it asked for, so pressing the picked scene off is refused
  // here and stands for Cooking, as shadcn's `value[0] ?? "cooking"` does.
  protected fallBackToCooking(change: ToggleGroupValueChange<string>): void {
    if (change.value.length > 0) return;
    change.cancel();
    this.chooseScene('cooking');
  }

  protected chooseScene(value: string | undefined): void {
    if (value === undefined || !isScene(value)) return;
    this.scene.set(value);
    this.levels.set(SCENES[value]);
  }

  protected setLevel(key: Level, value: number | readonly number[]): void {
    this.levels.update((levels) => ({ ...levels, [key]: typeof value === 'number' ? [value] : [...value] }));
  }
}
