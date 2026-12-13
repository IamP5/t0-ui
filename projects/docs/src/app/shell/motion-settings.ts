import { DOCUMENT, Injectable, afterRenderEffect, computed, effect, inject, signal } from '@angular/core';
// Not the '@t0/theme' barrel: it has no side-effect flag, so it put the palettes and both compilers, 44 kB, in the initial bundle.
import { motionLevels, type MotionLevel } from '@t0/theme/motion/tokens';

export interface MotionSettingsState {
  readonly level: MotionLevel;
  /** `--motion-speed` and `--motion-intensity`. Picking a level resets both to the level's values. */
  readonly speed: number;
  readonly intensity: number;
  /** Forces `data-motion="reduced"` on the app, as if the system asked for reduced motion. */
  readonly reduced: boolean;
}

const initial = (level: MotionLevel): MotionSettingsState => ({
  level,
  speed: motionLevels[level].speed,
  intensity: motionLevels[level].intensity,
  reduced: false,
});

/** The app's own motion. Applied to `<html>`, so every page follows the knobs on /motion. */
@Injectable({ providedIn: 'root' })
export class MotionSettings {
  private readonly root = inject(DOCUMENT).documentElement;
  readonly state = signal<MotionSettingsState>(initial('default'));
  readonly tuned = computed(() => {
    const { level, speed, intensity } = this.state();
    return speed !== motionLevels[level].speed || intensity !== motionLevels[level].intensity;
  });

  constructor() {
    effect(() => {
      const { level, speed, intensity } = this.state();
      this.root.setAttribute('data-motion', level);
      this.root.style.setProperty('--motion-speed', String(speed));
      this.root.style.setProperty('--motion-intensity', String(intensity));
    });
    // Tells a script that reads the settings, `injectMotion` of @/lib/motion-policy, to read them
    // again. Site layout writes `reduced` in its template, so this waits for the render. The name is
    // that file's MOTION_CHANGE, written out: an import would put the file in the initial bundle.
    afterRenderEffect({
      read: () => {
        this.state();
        this.root.dispatchEvent(new Event('t0-motion-change'));
      },
    });
  }

  setLevel(level: MotionLevel): void {
    this.state.update((s) => ({ ...initial(level), reduced: s.reduced }));
  }

  setSpeed(speed: number): void {
    this.state.update((s) => ({ ...s, speed }));
  }

  setIntensity(intensity: number): void {
    this.state.update((s) => ({ ...s, intensity }));
  }

  setReduced(reduced: boolean): void {
    this.state.update((s) => ({ ...s, reduced }));
  }

  reset(): void {
    this.state.update((s) => initial(s.level));
  }
}
