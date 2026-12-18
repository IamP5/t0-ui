import {
  DOCUMENT,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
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
  contrastIssues,
  isTranslucentMenu,
  parseOklch,
  themeToCss,
  type MenuAccent,
  type PresetCodeError,
  parsePrimary,
} from '@t0/theme';
import { PREVIEW_CONTEXT } from '@/blocks/preview-context';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog/alert-dialog';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card/card';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuSeparator, MenuShortcut, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { FieldGroup, FieldSeparator } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Separator } from '@/components/ui/separator/separator';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { PopupLazy } from '@/lib/popup';
import { colorScheme, toggleColorScheme } from '../shell/color-scheme';
import { PlainCode } from '../docs/code/plain-code';
import { ViewOutlet } from '../pages/preview/view';
import { HeaderActions } from '../site/header-actions';
import { Icon } from '@/lib/icon';
import { SiteIcon } from '../site/icons';
import {
  DEFAULT_STATE,
  compileState,
  isLockable,
  describeCodeError,
  parsePresetInput,
  parseUrl,
  pickerRows,
  presetCommand,
  previewContext,
  previewOf,
  resetState,
  setAxis,
  setMenuChoice,
  initCommand,
  shadcnAddCommand,
  shuffle,
  themeStyle,
  toUrl,
  v0Url,
  type AxisKey,
  type BuilderState,
  type LockKey,
  type MenuChoice,
  type PickerRow,
} from './builder';
import { FRAME_STYLES } from './frame';
import { findView } from './generated/views';
import { LIBRARY_LOGOS, PICKER_ICONS, menuColorIcon, menuIcon, v0Icon } from './icons';
import { PreviewIcons } from './preview-icons';
import { ActionMenu } from './action-menu';
import { MenuColorSurface } from './menu-color';
import { DEFAULT_ITEM, EXPLORER_GROUPS, EXPLORER_ITEMS, PREVIEW_SWITCH, SAMPLE, TOUCH, parseItem, type ItemName } from './items';
import { CreatePicker, PICKER_CONTENT, PICKER_ITEM, PICKER_SEPARATOR, PICKER_TRIGGER, type PickerPlacement } from './picker';
import { PreviewOverride } from './preview-override';
import { previewStyle } from './preview-style';
import { ThemePreview } from './theme-preview';
import { TouchPreview } from './touch-preview';

const PICKER_START = 'oklch(0.55 0.2 260)';

// Upstream's hooks/use-mobile.ts: below Tailwind's md the customizer is a strip under the preview.
const MOBILE = '(max-width: 767px)';

/** The builder's state, held where the provider of the preview context can read it. */
const BUILDER_STATE = new InjectionToken<WritableSignal<BuilderState>>('BUILDER_STATE');

// Upstream's app/(app)/(create)/create/page.tsx and components/customizer.tsx: the preview and the
// customizer card beside it, which is a strip of the same pickers under the preview below md.
// Upstream previews in an iframe. This draws the item in the page, on a surface that carries the
// built theme as inline variables, and hands it the live preview context.
//
// The customizer draws the registry's nova components, as upstream's draws base-nova. The preview
// draws the components as they are authored, with their `cn-*` names, from ./generated, and the
// class of the chosen style on its surface gives each name its rules: see preview-style.ts.
@Component({
  selector: 'docs-create-page',
  imports: [
    ActionMenu,
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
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
    CreatePicker,
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    FieldGroup,
    FieldSeparator,
    Input,
    Menu,
    MenuColorSurface,
    MenuContent,
    MenuGroup,
    MenuItem,
    MenuSeparator,
    MenuShortcut,
    MenuTrigger,
    PlainCode,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
    Separator,
    SiteIcon,
    Icon,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
    ThemePreview,
    TouchPreview,
    ViewOutlet,
  ],
  providers: [
    { provide: BUILDER_STATE, useFactory: () => signal(DEFAULT_STATE) },
    PreviewOverride,
    {
      provide: PREVIEW_CONTEXT,
      useFactory: () => {
        const state = inject(BUILDER_STATE);
        const override = inject(PreviewOverride);
        return computed(() => previewContext(previewOf(state(), override.value())));
      },
    },
  ],
  encapsulation: ViewEncapsulation.None,
  styles: FRAME_STYLES,
  styleUrl: './preview-fonts.css',
  host: {
    class:
      'relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden section-soft [--customizer-width:--spacing(48)] [--gap:--spacing(4)] md:[--gap:--spacing(6)] 2xl:[--customizer-width:--spacing(56)]',
    '(document:keydown)': 'onKeydown($event)',
  },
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
  protected readonly override = inject(PreviewOverride);
  /** What the preview draws: the state, with the value of a highlighted picker item over it. The card shows the state. */
  readonly shown = computed(() => previewOf(this.state(), this.override.value()));
  readonly shownCompiled = computed(() => (this.override.value() ? compileState(this.shown()) : this.compiled()));
  readonly previewVars = computed(() => themeStyle(this.shownCompiled(), this.mode()));
  protected readonly style = previewStyle(() => this.shown().preset.style);
  /** Upstream's hooks/use-locks.tsx: the rows Shuffle keeps. They last while the page does and are in no URL. */
  readonly locks = signal<ReadonlySet<LockKey>>(new Set());
  protected readonly isLockable = isLockable;
  protected readonly findView = findView;
  readonly addCommand = computed(() => shadcnAddCommand(this.state(), this.origin));
  readonly initCommand = computed(() => initCommand(this.state(), this.origin));
  readonly v0Url = computed(() => v0Url(this.state(), this.origin));
  readonly fontInstall = computed(() => {
    const { font, fontHeading } = this.state().preset;
    const packages = new Set([FONT_DEFINITIONS[font].package]);
    if (fontHeading !== 'inherit') packages.add(FONT_DEFINITIONS[fontHeading].package);
    return `npm install ${[...packages].join(' ')}`;
  });

  readonly rows = computed(() => pickerRows(this.state(), this.mode() === 'dark'));
  /** menu-picker.tsx's `lastSolidMenuAccentRef`: the accent a solid menu had last, which a menu made solid again takes. */
  private solidAccent: MenuAccent = DEFAULT_STATE.preset.menuAccent;
  readonly presetLabel = computed(() => (this.copied() ? 'Copied' : presetCommand(this.state())));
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
  /** True for 2s after the preset is copied: its button reads `Copied`, and a live region says it. */
  readonly copied = signal(false);
  readonly codeOpen = signal(false);
  readonly resetOpen = signal(false);
  readonly navigateOpen = signal(false);
  // Upstream's hooks/use-history.tsx: every state the URL has held, and which of them it holds now.
  // The first is the default, so a link that names a preset can be undone to the default, as upstream's.
  private readonly history = signal<{ readonly entries: readonly BuilderState[]; readonly index: number }>({ entries: [DEFAULT_STATE], index: 0 });
  readonly canUndo = computed(() => this.history().index > 0);
  readonly canRedo = computed(() => this.history().index < this.history().entries.length - 1);
  // main-menu.tsx names the keys of an Apple keyboard on Apple's platforms.
  protected readonly mac = /Mac|iPhone|iPad|iPod/.test(this.document.defaultView?.navigator.platform || this.document.defaultView?.navigator.userAgent || '');
  readonly presetOpen = signal(false);
  readonly presetInput = signal('');
  readonly nextPreset = computed(() => parsePresetInput(this.presetInput(), this.state()));
  readonly presetInvalid = computed(() => this.presetInput().trim().length > 0 && this.nextPreset() === null);

  private readonly cardRef = viewChild<ElementRef<HTMLElement>>('card');
  private readonly mobile = signal(false);
  readonly placement = computed<PickerPlacement>(() => ({ mobile: this.mobile(), anchor: this.cardRef()?.nativeElement }));

  protected readonly itemGroups = EXPLORER_GROUPS.map((group) => ({ label: group.label, options: group.items }));
  protected readonly itemLabel = computed(() => EXPLORER_ITEMS.find((item) => item.value === this.item())?.label ?? '');
  protected readonly sample = SAMPLE;
  protected readonly touch = TOUCH;
  protected readonly switcher = PREVIEW_SWITCH;
  protected readonly switched = computed(() => PREVIEW_SWITCH.some((item) => item.value === this.item()));
  protected readonly v0 = v0Icon;
  protected readonly menuIcon = menuIcon;
  protected readonly icons = PICKER_ICONS;
  protected readonly logos = LIBRARY_LOGOS;
  private readonly previewIcons = inject(PreviewIcons);
  /** picker.tsx: the check of a row's list is drawn in the icon library of the preset, not in one a row previews. */
  protected readonly checkIcon = computed(() => this.previewIcons.of(this.state().preset.iconLibrary, 'IconCheck Tick02Icon CheckIcon RiCheckLine'));
  protected readonly menuColorIcon = menuColorIcon;
  protected readonly pickerTrigger = PICKER_TRIGGER;
  protected readonly pickerContent = PICKER_CONTENT;
  protected readonly pickerItem = PICKER_ITEM;
  protected readonly pickerSeparator = PICKER_SEPARATOR;
  // picker.tsx's PickerShortcut.
  protected readonly pickerShortcut = 'ml-auto text-xs tracking-widest text-neutral-400! group-focus/dropdown-menu-item:text-neutral-100';
  // main-menu.tsx adds these to PickerTrigger.
  protected readonly menuTrigger = `${PICKER_TRIGGER} flex items-center justify-between gap-2 rounded-lg px-1.75 ring-1 ring-foreground/10 focus-visible:ring-1`;
  // What each picker draws at its end: a swatch, or the letters Aa or an icon.
  protected readonly swatchGlyph = 'pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 rounded-full bg-(--color) select-none md:right-2.5';
  // accent-picker.tsx fills the two paths of its mark.
  protected readonly filledIcon = 'size-4 *:fill-muted-foreground/30 data-[fill=full]:*:fill-foreground';
  protected readonly markGlyph =
    'pointer-events-none absolute top-1/2 right-4 flex size-4 -translate-y-1/2 items-center justify-center text-base text-foreground select-none md:right-2.5';
  // icon-library-picker.tsx: the mark of a library keeps the size its file states, in a box of 16px.
  protected readonly logoGlyph = `${this.markGlyph} *:[svg]:text-foreground!`;
  // copy-preset.tsx, open-preset.tsx and random-button.tsx give their outline buttons these.
  protected readonly footerButton =
    'touch-manipulation bg-transparent! px-2! py-0! text-sm! transition-none select-none hover:bg-muted! pointer-coarse:h-10!';
  // open-preset.tsx's PRESET_EXAMPLE.
  protected readonly presetPlaceholder = 'b2D0wqNxT or --preset b2D0wqNxT';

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
      this.record(parsed.state);
    });

    const media = this.document.defaultView?.matchMedia?.(MOBILE);
    if (media) {
      const update = () => this.mobile.set(media.matches);
      update();
      media.addEventListener('change', update);
      inject(DestroyRef).onDestroy(() => media.removeEventListener('change', update));
    }

    effect(() => {
      const { menuColor, menuAccent } = this.state().preset;
      if (!isTranslucentMenu(menuColor)) this.solidAccent = menuAccent;
    });

    // The preview draws the icon library that is shown, a highlighted one too. Other pages draw
    // from the same tree, in Lucide.
    const icons = this.previewIcons;
    effect(() => icons.chosen.set(this.shown().preset.iconLibrary));
    inject(DestroyRef).onDestroy(() => icons.chosen.set('lucide'));

    const slot = inject(HeaderActions).template;
    effect(() => slot.set(this.headerActions()));
    inject(DestroyRef).onDestroy(() => slot.set(null));
  }

  setAxis(key: AxisKey, value: string): void {
    this.commit(setAxis(this.state(), key, value));
  }

  setRow(row: PickerRow, value: string): void {
    this.setAxis(row.key, value);
  }

  /** A row whose groups are choices of their own: the menu's color and its surface. */
  setChoice(row: PickerRow, choice: { name: string; value: string }): void {
    if (row.key === 'menuColor') this.commit(setMenuChoice(this.state(), choice.name as MenuChoice, choice.value, this.solidAccent));
  }

  /** A highlighted item of a row previews its value. */
  previewRow(row: PickerRow, value: string): void {
    this.override.set({ key: row.key, value });
  }

  previewChoice(row: PickerRow, choice: { name: string; value: string }): void {
    if (row.key === 'menuColor') this.override.set({ choice: choice.name as MenuChoice, value: choice.value, solidAccent: this.solidAccent });
  }

  toggleLock(key: LockKey): void {
    this.locks.update((locks) => {
      const next = new Set(locks);
      if (!next.delete(key)) next.add(key);
      return next;
    });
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
    this.commit(resetState(this.state()));
  }

  confirmReset(): void {
    this.reset();
    this.resetOpen.set(false);
  }

  // Upstream's hooks: use-action-menu.ts, use-history.tsx, use-open-preset.tsx, use-random.tsx and
  // use-reset.tsx. The shell toggles the theme on D on every page. A key typed into a field is the
  // field's, but for Cmd+P, which upstream takes from anywhere.
  onKeydown(event: KeyboardEvent): void {
    const command = event.metaKey || event.ctrlKey;
    if (event.key === 'p' && command) {
      event.preventDefault();
      this.navigateOpen.update((open) => !open);
      return;
    }
    const target = event.target;
    if (
      (target instanceof HTMLElement && target.isContentEditable) ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement
    )
      return;
    const key = event.key.toLowerCase();
    if (command) {
      if ((key === 'z' && event.shiftKey) || (key === 'y' && event.ctrlKey)) {
        event.preventDefault();
        this.redo();
      } else if (key === 'z') {
        event.preventDefault();
        this.undo();
      }
    } else if (event.key === 'o' && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      this.presetOpen.set(true);
    } else if (event.key === 'r' && !event.shiftKey) {
      event.preventDefault();
      this.shuffle();
    } else if (event.key === 'R' && event.shiftKey) {
      // Shift+R asks to reset, and confirms when it is already asking.
      event.preventDefault();
      if (this.resetOpen()) this.confirmReset();
      else this.resetOpen.set(true);
    }
  }

  undo(): void {
    this.go(-1);
  }

  redo(): void {
    this.go(1);
  }

  toggleTheme(): void {
    toggleColorScheme();
  }

  shuffle(): void {
    this.commit(shuffle(this.state(), Math.random, this.locks()));
  }

  async copyPreset(): Promise<void> {
    try {
      await navigator.clipboard.writeText(presetCommand(this.state()));
    } catch {
      return;
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  setPresetOpen(open: boolean): void {
    this.presetOpen.set(open);
    if (!open) this.presetInput.set('');
  }

  openPreset(event: Event): void {
    event.preventDefault();
    const next = this.nextPreset();
    if (!next) return;
    this.commit(next);
    this.setPresetOpen(false);
  }

  /** A state the URL comes to hold is a new entry after the one it held, and drops the ones undone. */
  private record(state: BuilderState): void {
    const { entries, index } = this.history();
    if (sameState(entries[index], state)) return;
    this.history.set({ entries: [...entries.slice(0, index + 1), state], index: index + 1 });
  }

  private go(step: 1 | -1): void {
    const { entries, index } = this.history();
    const next = entries[index + step];
    if (!next) return;
    this.history.set({ entries, index: index + step });
    this.state.set(next);
    this.urlError.set(null);
    this.navigate();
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

const sameState = (a: BuilderState, b: BuilderState): boolean => {
  const [x, y] = [toUrl(a), toUrl(b)];
  return x.preset === y.preset && x.primary === y.primary;
};
