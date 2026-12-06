import { Component, computed, inject } from '@angular/core';
import {
  defaultMotionTokens,
  motionLevels,
  motionUtilities,
  type MotionLevel,
  type MotionUtility,
  type Timing,
} from '@t0/theme';
import { Button } from '@/components/ui/button/button';
import { MotionSettings } from '../shell/motion-settings';
import { DocsCodeBlock } from '../ui/code-block';
import { DocsSegmented, type SegmentedOption } from '../ui/segmented';
import { DocsSlider } from '../ui/slider';
import { DocsSwitch } from '../ui/switch';
import { MotionDemo } from './motion-demo';
import { MotionTokens } from './motion-tokens';
import { SpringEditor } from './spring-editor';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

@Component({
  selector: 'docs-motion-page',
  imports: [
    Button,
    DocsCodeBlock,
    DocsSegmented,
    DocsSlider,
    DocsSwitch,
    MotionDemo,
    MotionTokens,
    SpringEditor,
  ],
  templateUrl: './motion-page.html',
})
export class MotionPage {
  protected readonly motion = inject(MotionSettings);
  protected readonly levels: readonly SegmentedOption[] = (
    Object.keys(motionLevels) as MotionLevel[]
  ).map((level) => ({ value: level, label: capitalize(level) }));
  protected readonly utilities = Object.keys(motionUtilities) as MotionUtility[];
  protected readonly level = computed(() => this.motion.state().level);
  protected readonly facts = (() => {
    const { duration, role, exitRatio } = defaultMotionTokens;
    const ms = (t: Timing) => (t.kind === 'tween' ? `${duration[t.duration]} ms` : 'a spring');
    return {
      effects: ms(role.effects),
      exit: ms(role.exit),
      exitPercent: `${Math.round(exitRatio * 100)}%`,
      press: ms(role.press),
    };
  })();

  protected setLevel(value: string): void {
    if (value in motionLevels) this.motion.setLevel(value as MotionLevel);
  }

  protected readonly globalCss = `:root {
  --motion-speed: 0.8;       /* every duration × 0.8 */
  --motion-intensity: 0.5;   /* every distance, scale and blur × 0.5 */
  --motion-duration-spatial: var(--motion-duration-moderate);
  --motion-ease-spatial: var(--motion-ease-standard);
}`;

  protected readonly levelHtml = `<html data-motion="subtle">  <!-- none | subtle | default | expressive -->
<section data-motion="reduced">  <!-- movement off here, fades stay -->`;

  protected readonly instanceHtml = `<div t0DialogContent
  style="--motion-duration: 500ms; --motion-zoom-from: 0.9; --motion-exit-duration: 120ms">
</div>`;
}
