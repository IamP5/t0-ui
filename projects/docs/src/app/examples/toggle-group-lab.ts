import { Component, signal } from '@angular/core';
import { LucideItalic, LucideLetterB, LucideUnderline } from '@lucide/angular';
import { ToggleGroup, ToggleGroupIndicator, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 'docs-toggle-group-lab',
  imports: [LucideItalic, LucideLetterB, LucideUnderline, ToggleGroup, ToggleGroupIndicator, ToggleGroupItem],
  template: `
    <div class="flex flex-col gap-6">
      @for (variant of variants; track variant) {
        @for (spacing of spacings; track spacing) {
          <div class="flex flex-wrap items-center gap-4">
            @for (size of sizes; track size) {
              <div
                t0ToggleGroup
                multiple
                [variant]="variant"
                [size]="size"
                [spacing]="spacing"
                [defaultValue]="['italic']"
                [attr.aria-label]="'Formatting ' + variant + '-' + size + '-' + spacing"
              >
                <button t0ToggleGroupItem value="bold" [attr.aria-label]="'Bold ' + variant + '-' + size + '-' + spacing">
                  <svg lucideLetterB />
                </button>
                <button t0ToggleGroupItem value="italic" [attr.aria-label]="'Italic ' + variant + '-' + size + '-' + spacing">
                  <svg lucideItalic />
                </button>
                <button t0ToggleGroupItem value="underline" [attr.aria-label]="'Underline ' + variant + '-' + size + '-' + spacing">
                  <svg lucideUnderline />
                </button>
              </div>
            }
          </div>
        }
      }

      <div class="flex flex-wrap items-start gap-4">
        @for (spacing of spacings; track spacing) {
          <div
            t0ToggleGroup
            variant="outline"
            orientation="vertical"
            [deselectable]="false"
            [spacing]="spacing"
            [defaultValue]="['center']"
            [attr.aria-label]="'Alignment vertical-' + spacing"
          >
            <button t0ToggleGroupItem value="start">Start vertical-{{ spacing }}</button>
            <button t0ToggleGroupItem value="center">Center vertical-{{ spacing }}</button>
            <button t0ToggleGroupItem value="end">End vertical-{{ spacing }}</button>
          </div>
        }
        <div t0ToggleGroup orientation="vertical" [loop]="false" aria-label="Density plain-vertical">
          <button t0ToggleGroupItem value="compact">Compact</button>
          <button t0ToggleGroupItem value="cozy">Cozy</button>
          <button t0ToggleGroupItem value="roomy">Roomy</button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <div t0ToggleGroup variant="outline" [spacing]="0" aria-label="View with icons">
          <button t0ToggleGroupItem value="draft"><svg lucideLetterB data-icon="inline-start" /> Draft</button>
          <button t0ToggleGroupItem value="review">Review <svg lucideItalic data-icon="inline-end" /></button>
        </div>
        <div t0ToggleGroup aria-label="Mixed looks">
          <button t0ToggleGroupItem value="plain">Plain default</button>
          <button t0ToggleGroupItem value="edged" variant="outline" size="sm">Edged small</button>
          <button t0ToggleGroupItem value="tall" variant="outline" size="lg">Edged large</button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <div t0ToggleGroup variant="outline" multiple disabled [defaultValue]="['locked-on']" aria-label="Disabled group">
          <button t0ToggleGroupItem value="locked-on">Locked on</button>
          <button t0ToggleGroupItem value="locked-off">Locked off</button>
        </div>
        <div t0ToggleGroup variant="outline" multiple aria-label="One unavailable">
          <button t0ToggleGroupItem value="free">Available</button>
          <button t0ToggleGroupItem value="taken" disabled>Unavailable</button>
          <button t0ToggleGroupItem value="broken" aria-invalid="true">Invalid</button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <div t0ToggleGroup variant="outline" multiple [spacing]="0" [(value)]="marks" aria-label="Controlled marks">
          <button t0ToggleGroupItem value="strong">Strong</button>
          <button t0ToggleGroupItem value="emphasis">Emphasis</button>
          <button t0ToggleGroupItem value="code">Code</button>
        </div>
        <span class="text-sm text-muted-foreground">Marks: {{ marks().join(', ') || 'none' }}</span>
      </div>

      @for (variant of variants; track variant) {
        <div class="flex flex-wrap items-start gap-4">
          @for (spacing of spacings; track spacing) {
            @for (orientation of orientations; track orientation) {
              <div
                t0ToggleGroup
                [variant]="variant"
                [spacing]="spacing"
                [orientation]="orientation"
                [defaultValue]="['week']"
                [attr.aria-label]="'Range ' + variant + '-' + orientation + '-' + spacing"
              >
                <span t0ToggleGroupIndicator></span>
                <button t0ToggleGroupItem value="day" [attr.aria-label]="'Day ' + variant + '-' + orientation + '-' + spacing">Day</button>
                <button t0ToggleGroupItem value="week" [attr.aria-label]="'Week ' + variant + '-' + orientation + '-' + spacing">This week</button>
                <button t0ToggleGroupItem value="quarter" [attr.aria-label]="'Quarter ' + variant + '-' + orientation + '-' + spacing">Quarter</button>
              </div>
            }
          }
        </div>
      }
      <div class="flex flex-wrap items-center gap-4">
        <div t0ToggleGroup variant="outline" size="sm" disabled [defaultValue]="['on']" aria-label="Disabled with an indicator">
          <span t0ToggleGroupIndicator></span>
          <button t0ToggleGroupItem value="on">Indicator on</button>
          <button t0ToggleGroupItem value="off">Indicator off</button>
        </div>
        <div t0ToggleGroup size="lg" [defaultValue]="['round']" aria-label="Toggles of any shape">
          <span t0ToggleGroupIndicator></span>
          <button t0ToggleGroupItem value="round" class="rounded-full">Round</button>
          <button t0ToggleGroupItem value="square" class="rounded-none">Square</button>
        </div>
      </div>
    </div>
  `,
})
export class ToggleGroupLab {
  protected readonly variants = ['default', 'outline'] as const;
  protected readonly sizes = ['sm', 'default', 'lg'] as const;
  protected readonly spacings = [2, 0] as const;
  protected readonly orientations = ['horizontal', 'vertical'] as const;
  protected readonly marks = signal(['strong']);
}
