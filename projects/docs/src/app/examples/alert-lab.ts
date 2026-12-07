import { Component } from '@angular/core';
import { LucideCircleExclamationPoint, LucideInfo } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 'docs-alert-lab',
  imports: [
    Alert,
    AlertAction,
    AlertDescription,
    AlertTitle,
    Button,
    ButtonPrimitive,
    LucideCircleExclamationPoint,
    LucideInfo,
  ],
  template: `
    <div class="grid w-full max-w-md items-start gap-4">
      @for (variant of variants; track variant) {
        <div t0Alert role="alert" [variant]="variant">
          <svg lucideInfo />
          <div t0AlertTitle>Icon, title and description, {{ variant }}</div>
          <div t0AlertDescription>The icon spans both rows and takes the color of the title.</div>
        </div>

        <div t0Alert role="alert" [variant]="variant">
          <div t0AlertTitle>No icon, {{ variant }}</div>
          <div t0AlertDescription>Without an icon the alert has one column.</div>
        </div>

        <div t0Alert role="alert" [variant]="variant">
          <svg lucideCircleExclamationPoint />
          <div t0AlertTitle>Title only, {{ variant }}</div>
        </div>

        <div t0Alert role="alert" [variant]="variant">
          <div t0AlertDescription>Description only, {{ variant }}.</div>
        </div>

        <div t0Alert role="alert" [variant]="variant">
          <svg lucideInfo />
          <div t0AlertTitle>With an action, {{ variant }}</div>
          <div t0AlertDescription>The alert keeps room on the right for the action.</div>
          <div t0AlertAction>
            <button t0Button size="xs" [variant]="variant === 'default' ? 'default' : 'outline'">
              Review {{ variant }}
            </button>
          </div>
        </div>

        <div t0Alert role="alert" [variant]="variant">
          <svg lucideCircleExclamationPoint class="size-5" />
          <div t0AlertTitle>
            Links and paragraphs, {{ variant }}. Read the <a uiButton href="/components/alert">{{ variant }} title link</a>.
          </div>
          <div t0AlertDescription>
            <p>A paragraph that is not the last one has space under it.</p>
            <p>A link is underlined: <a uiButton href="/components/alert">{{ variant }} description link</a>.</p>
          </div>
        </div>
      }
    </div>
  `,
})
export class AlertLab {
  protected readonly variants = ['default', 'destructive'] as const;
}
