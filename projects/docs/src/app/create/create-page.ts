import { DOCUMENT, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerInput,
  ColorPickerSlider,
  ColorPickerSliderThumb,
} from '@ui-sdk/angular/color-picker';
import { usePreference } from '@ui-sdk/angular/preferences';
import {
  CONTRAST_PAIRS,
  FONT_DEFINITIONS,
  PRESET_AXES,
  contrastIssues,
  parseOklch,
  themeToCss,
  type PresetCodeError,
} from '@t0/theme';
import { Button } from '@/components/ui/button/button';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { colorScheme } from '../shell/color-scheme';
import { DocsCodeBlock } from '../ui/code-block';
import { DocsSegmented } from '../ui/segmented';
import { DocsSelect } from '../ui/select';
import {
  DEFAULT_STATE,
  SEGMENTED_MAX,
  axisOptions,
  compileState,
  describeCodeError,
  humanize,
  parsePrimary,
  parseUrl,
  setAxis,
  shadcnAddCommand,
  themeStyle,
  toUrl,
  type AxisKey,
  type BuilderState,
} from './builder';
import { ThemePreview } from './theme-preview';

const PICKER_START = 'oklch(0.55 0.2 260)';

@Component({
  selector: 'docs-create-page',
  imports: [
    Button,
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaCanvas,
    ColorPickerAreaThumb,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    DocsCodeBlock,
    DocsSegmented,
    DocsSelect,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
    ThemePreview,
  ],
  templateUrl: './create-page.html',
})
export class CreatePage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly origin = this.document.location.origin;
  private readonly scheme = usePreference(colorScheme);

  readonly state = signal<BuilderState>(DEFAULT_STATE);
  /** Set while the URL holds a code that fails to decode. The state stays as it was. */
  readonly urlError = signal<{ code: string; error: PresetCodeError } | null>(null);

  readonly compiled = computed(() => compileState(this.state()));
  readonly code = computed(() => toUrl(this.state()).preset);
  readonly css = computed(() => themeToCss(this.compiled()));
  readonly issues = computed(() => contrastIssues(this.compiled()));
  // The scheme resolves after the first render. Until then the class the inline script in
  // index.html set is the truth, and reading it avoids a light preview flashing in dark mode.
  readonly mode = computed(() => {
    const { resolved } = this.scheme();
    const dark =
      resolved === 'unknown'
        ? this.document.documentElement.classList.contains('dark')
        : resolved === 'dark';
    return dark ? 'dark' : 'light';
  });
  readonly previewVars = computed(() => themeStyle(this.compiled(), this.mode()));
  readonly shareUrl = computed(() => {
    const { preset, primary } = toUrl(this.state());
    const query = new URLSearchParams({ preset, ...(primary ? { primary } : {}) });
    return `${this.origin}/create?${query}`;
  });
  readonly addCommand = computed(() => shadcnAddCommand(this.state(), this.origin));
  readonly fontInstall = computed(() => {
    const { font, fontHeading } = this.state().preset;
    const packages = new Set([FONT_DEFINITIONS[font].package]);
    if (fontHeading !== 'inherit') packages.add(FONT_DEFINITIONS[fontHeading].package);
    return `npm install ${[...packages].join(' ')}`;
  });

  readonly controls = computed(() =>
    PRESET_AXES.map((axis) => ({
      key: axis.key,
      label: humanize(axis.key),
      id: `axis-${axis.key}`,
      segmented: axis.values.length <= SEGMENTED_MAX,
      options: axisOptions(axis, this.state().preset),
      value: this.state().preset[axis.key] as string,
    })),
  );
  /** Starts on the preset's primary; a gray one would leave the hue slider with nothing to show. */
  readonly pickerValue = computed(() => {
    const current = this.state().primary ?? this.compiled().light.primary;
    return (parseOklch(current)?.c ?? 0) < 0.02 ? PICKER_START : current;
  });
  readonly pairCount = CONTRAST_PAIRS.length * 2;
  readonly errorMessage = computed(() => {
    const e = this.urlError();
    return e && describeCodeError(e.code, e.error);
  });
  readonly copiedLink = signal(false);

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const code = params.get('preset');
      const parsed = parseUrl({ preset: code, primary: params.get('primary') });
      if (!parsed.ok) {
        this.urlError.set({ code: code ?? '', error: parsed.error });
        return;
      }
      this.urlError.set(null);
      this.state.set(parsed.state);
    });
  }

  setAxis(key: AxisKey, value: string): void {
    this.commit(setAxis(this.state(), key, value));
  }

  /** Drags restyle on every step and write the URL once, on commit. */
  setPrimary(value: string, commit: boolean): void {
    const primary = parsePrimary(value);
    if (!primary) return;
    const next = { ...this.state(), primary };
    if (commit) this.commit(next);
    else this.state.set(next);
  }

  clearPrimary(): void {
    this.commit({ ...this.state(), primary: null });
  }

  reset(): void {
    this.commit(DEFAULT_STATE);
  }

  async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.shareUrl());
    } catch {
      return;
    }
    this.copiedLink.set(true);
    setTimeout(() => this.copiedLink.set(false), 1500);
  }

  private commit(next: BuilderState): void {
    this.state.set(next);
    this.urlError.set(null);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toUrl(next),
      replaceUrl: true,
    });
  }
}
