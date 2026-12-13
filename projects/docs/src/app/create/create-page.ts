import {
  DOCUMENT,
  Component,
  DestroyRef,
  InjectionToken,
  computed,
  effect,
  inject,
  signal,
  viewChild,
  type TemplateRef,
  type WritableSignal,
} from '@angular/core';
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
import { PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card/card';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Separator } from '@/components/ui/separator/separator';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { PopupLazy } from '@/lib/popup';
import { colorScheme } from '../shell/color-scheme';
import { PlainCode } from '../docs/code/plain-code';
import { ViewOutlet } from '../pages/preview/view';
import { StyleRhea } from '../pages/style-rhea';
import { HeaderActions } from '../site/header-actions';
import { SiteIcon, type SiteIconData } from '../site/icons';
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
  previewContext,
  setAxis,
  shadcnAddCommand,
  themeStyle,
  toUrl,
  v0Url,
  type AxisKey,
  type BuilderState,
} from './builder';
import { DEFAULT_ITEM, EXPLORER_GROUPS, EXPLORER_ITEMS, PREVIEW_SWITCH, SAMPLE, parseItem, type ItemName } from './items';
import { ThemePreview } from './theme-preview';

const PICKER_START = 'oklch(0.55 0.2 260)';

// Upstream's Icons.v0.
const v0Icon: SiteIconData = {
  viewBox: '0 0 40 20',
  paths: [
    'M23.3919 0H32.9188C36.7819 0 39.9136 3.13165 39.9136 6.99475V16.0805H36.0006V6.99475C36.0006 6.90167 35.9969 6.80925 35.9898 6.71766L26.4628 16.079C26.4949 16.08 26.5272 16.0805 26.5595 16.0805H36.0006V19.7762H26.5595C22.6964 19.7762 19.4788 16.6139 19.4788 12.7508V3.68923H23.3919V12.7508C23.3919 12.9253 23.4054 13.0977 23.4316 13.2668L33.1682 3.6995C33.0861 3.6927 33.003 3.68923 32.9188 3.68923H23.3919V0Z',
    'M13.7688 19.0956L0 3.68759H5.53933L13.6231 12.7337V3.68759H17.7535V17.5746C17.7535 19.6705 15.1654 20.6584 13.7688 19.0956Z',
  ],
};

/** The builder's state, held where the provider of the preview context can read it. */
const BUILDER_STATE = new InjectionToken<WritableSignal<BuilderState>>('BUILDER_STATE');

// Upstream's app/(app)/(create)/create/page.tsx: the customizer card and the preview beside it.
// Upstream previews in an iframe. This draws the item in the page, on a surface that carries the
// built theme as inline variables, and hands it the live preview context.
@Component({
  selector: 'docs-create-page',
  imports: [
    Button,
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    ColorPicker,
    ColorPickerArea,
    ColorPickerAreaCanvas,
    ColorPickerAreaThumb,
    ColorPickerInput,
    ColorPickerSlider,
    ColorPickerSliderThumb,
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DocsSegmented,
    DocsSelect,
    PlainCode,
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectGroupLabel,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Separator,
    SiteIcon,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
    ThemePreview,
    StyleRhea,
    ViewOutlet,
  ],
  providers: [
    { provide: BUILDER_STATE, useFactory: () => signal(DEFAULT_STATE) },
    {
      provide: PREVIEW_CONTEXT,
      useFactory: () => {
        const state = inject(BUILDER_STATE);
        return computed(() => previewContext(state()));
      },
    },
  ],
  host: { class: 'relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden section-soft' },
  templateUrl: './create-page.html',
})
export class CreatePage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly origin = this.document.location.origin;
  private readonly scheme = usePreference(colorScheme);
  private readonly headerActions = viewChild.required<TemplateRef<unknown>>('headerActions');

  readonly state = inject(BUILDER_STATE);
  readonly item = signal<ItemName>(DEFAULT_ITEM);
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
  readonly shareUrl = computed(() => `${this.origin}/create?${new URLSearchParams(this.query())}`);
  readonly addCommand = computed(() => shadcnAddCommand(this.state(), this.origin));
  readonly v0Url = computed(() => v0Url(this.state(), this.origin));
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
  readonly codeOpen = signal(false);

  protected readonly groups = EXPLORER_GROUPS;
  protected readonly items = EXPLORER_ITEMS;
  protected readonly sample = SAMPLE;
  protected readonly switcher = PREVIEW_SWITCH;
  protected readonly switched = computed(() => PREVIEW_SWITCH.some((item) => item.value === this.item()));
  protected readonly v0 = v0Icon;

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.item.set(parseItem(params.get('item')));
      const code = params.get('preset');
      const parsed = parseUrl({ preset: code, primary: params.get('primary') });
      if (!parsed.ok) {
        this.urlError.set({ code: code ?? '', error: parsed.error });
        return;
      }
      this.urlError.set(null);
      this.state.set(parsed.state);
    });

    const slot = inject(HeaderActions).template;
    effect(() => slot.set(this.headerActions()));
    inject(DestroyRef).onDestroy(() => slot.set(null));
  }

  setAxis(key: AxisKey, value: string): void {
    this.commit(setAxis(this.state(), key, value));
  }

  setItem(value: unknown): void {
    this.item.set(parseItem(value as string));
    this.navigate();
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
    this.navigate();
  }

  /** `?preset=<code>&primary=<L C H>&item=<name>`, each left out at its default. */
  private query(): Record<string, string> {
    const { preset, primary } = toUrl(this.state());
    const item = this.item();
    return { preset, ...(primary ? { primary } : {}), ...(item === DEFAULT_ITEM ? {} : { item }) };
  }

  private navigate(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: this.query(), replaceUrl: true });
  }
}
