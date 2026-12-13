import { Directive, Injectable, TemplateRef, ViewContainerRef, computed, effect, inject, input, signal, untracked, type EmbeddedViewRef } from '@angular/core';
import type { LucideIconData, LucideIconInput } from '@lucide/angular';
import { IconDrawing, type IconData } from '@/lib/icon';
import { lazy } from '../shell/lazy';

// The icon library of the preview of the create page, as upstream's IconPlaceholder
// (app/(app)/(create)/components/icon-placeholder.tsx): every icon of a previewed component is
// drawn in the library the builder has chosen. scripts/icon-transform.ts writes each icon of the
// copy under ./generated as the pair
//
//   <svg *previewLucide lucideChevronDown class="…" />
//   <svg *previewIcon="'IconSelector UnfoldMoreIcon CaretDownIcon RiArrowDownSLine'; let icon" [t0Icon]="icon" class="…" />
//
// so Lucide is drawn by the same component as on every other page, and the other four by the
// registry's own renderer, projects/registry/src/lib/icon.ts, from data that loads when its
// library is first chosen. A page that is not the create page never chooses, and draws Lucide.

export type IconLibrary = 'lucide' | 'tabler' | 'hugeicons' | 'phosphor' | 'remixicon';
type DataLibrary = Exclude<IconLibrary, 'lucide'>;

/** The order of the names in the string a pair is written with: upstream's order of the props. */
export const NAME_ORDER: readonly DataLibrary[] = ['tabler', 'hugeicons', 'phosphor', 'remixicon'];

export type IconSet = Readonly<Record<string, IconData>>;

// One import per library, so each is a chunk of its own that loads when the library is chosen.
// `pnpm gen` writes them from the installed packages: see scripts/create-preview.ts.
export const ICON_SETS: Readonly<Record<DataLibrary, () => Promise<{ ICONS: IconSet }>>> = {
  tabler: () => import('./generated/icons/tabler'),
  hugeicons: () => import('./generated/icons/hugeicons'),
  phosphor: () => import('./generated/icons/phosphor'),
  remixicon: () => import('./generated/icons/remixicon'),
};

/** A lucide icon with the names upstream gives it in the other libraries, for an icon that is data. */
export interface NamedIcon {
  readonly lucide: LucideIconInput;
  readonly names: string;
}
/** What an icon that is data may be in the copy: named, or a lucide icon alone, which every library draws as Lucide. */
export type PreviewIconInput = LucideIconInput | NamedIcon;

export const named = (lucide: LucideIconInput, names: string): NamedIcon => ({ lucide, names });

const isNamed = (value: unknown): value is NamedIcon => typeof value === 'object' && value !== null && 'names' in value && 'lucide' in value;

@Injectable({ providedIn: 'root' })
export class PreviewIcons {
  /** The library the builder has chosen. The create page sets it, and sets it back when it is left. */
  readonly chosen = signal<IconLibrary>('lucide');
  /** The library a chosen one failed to load for, after `lazy()` has reloaded the tab once. */
  readonly failed = signal<IconLibrary | null>(null);
  /** For a spec: where the data of a library comes from. */
  sets: Readonly<Record<DataLibrary, () => Promise<{ ICONS: IconSet }>>> = ICON_SETS;

  private readonly loaded = signal<Partial<Record<DataLibrary, IconSet>>>({});
  private readonly asked = new Set<DataLibrary>();
  private readonly shown = signal<IconLibrary>('lucide');
  /** The library that is drawn: the chosen one once its data is in. Until then the one before stays, so no icon is ever missing. */
  readonly library = this.shown.asReadonly();

  constructor() {
    effect(() => {
      const library = this.chosen();
      if (library === 'lucide' || this.loaded()[library]) {
        this.shown.set(library);
        return;
      }
      if (this.asked.has(library)) return;
      this.asked.add(library);
      untracked(() => this.failed.set(null));
      lazy(this.sets[library]).then(
        ({ ICONS }) => this.loaded.update((sets) => ({ ...sets, [library]: ICONS })),
        () => {
          this.asked.delete(library);
          this.failed.set(library);
        },
      );
    });
  }

  /** The data of an icon in the library that is drawn, by the names of a pair. Null while Lucide is drawn, or for a name the library's set lacks. */
  data(names: string): IconData | null {
    const library = this.shown();
    if (library === 'lucide') return null;
    return this.of(library, names);
  }

  /**
   * The data of an icon in `library`, by the names of a pair, once the data of that library is in.
   * It asks for no data: the builder draws its own check marks in the library of the preset, which
   * was chosen before, whatever a row previews now.
   */
  of(library: IconLibrary, names: string): IconData | null {
    if (library === 'lucide') return null;
    return this.loaded()[library]?.[names.split(' ')[NAME_ORDER.indexOf(library)] ?? ''] ?? null;
  }
}

/**
 * The lucide half of a pair. `*previewLucide` keeps a lucide icon while Lucide is drawn.
 * `*previewLucide="icon; let lucide"` is for an icon that is data: it gives the lucide icon of a
 * named one, and keeps an icon with no names in every library.
 */
@Directive({ selector: '[previewLucide]' })
export class PreviewLucide {
  readonly ref = input<PreviewIconInput | '' | null | undefined>(undefined, { alias: 'previewLucide' });

  static ngTemplateContextGuard(_: PreviewLucide, context: unknown): context is { $implicit: LucideIconInput } {
    return true;
  }

  constructor() {
    const icons = inject(PreviewIcons);
    const template = inject<TemplateRef<{ $implicit: LucideIconInput | undefined }>>(TemplateRef);
    const container = inject(ViewContainerRef);
    let view: EmbeddedViewRef<{ $implicit: LucideIconInput | undefined }> | null = null;
    effect(() => {
      const ref = this.ref();
      const lucide = isNamed(ref) ? ref.lucide : ref || undefined;
      // An icon with no names has nothing else to be drawn as.
      const show = icons.library() === 'lucide' || (lucide !== undefined && !isNamed(ref));
      if (!show) {
        container.clear();
        view = null;
      } else if (view) {
        view.context.$implicit = lucide;
        view.markForCheck();
      } else view = container.createEmbeddedView(template, { $implicit: lucide });
    });
  }
}

/**
 * The other half. `*previewIcon="'<names>'; let icon"` gives the data of the icon in the library
 * that is drawn, and `*previewIcon="let icon of value"` that of a named icon that is data.
 * Nothing is drawn while Lucide is.
 */
@Directive({ selector: '[previewIcon]' })
export class PreviewIcon {
  readonly names = input<string | undefined>(undefined, { alias: 'previewIcon' });
  readonly of = input<PreviewIconInput | null | undefined>(undefined, { alias: 'previewIconOf' });

  static ngTemplateContextGuard(_: PreviewIcon, context: unknown): context is { $implicit: IconData } {
    return true;
  }

  constructor() {
    const icons = inject(PreviewIcons);
    const template = inject<TemplateRef<{ $implicit: IconData }>>(TemplateRef);
    const container = inject(ViewContainerRef);
    let view: EmbeddedViewRef<{ $implicit: IconData }> | null = null;
    effect(() => {
      const of = this.of();
      const names = this.names() || (isNamed(of) ? of.names : '');
      const data = names ? icons.data(names) : null;
      if (!data) {
        container.clear();
        view = null;
      } else if (view) {
        view.context.$implicit = data;
        view.markForCheck();
      } else view = container.createEmbeddedView(template, { $implicit: data });
    });
  }
}

const isData = (icon: LucideIconInput): icon is LucideIconData => typeof icon === 'object' && icon !== null && 'node' in icon;

/** A lucide icon as the SVG its component draws, which lib/icon.ts draws as it is written: lucide's attributes, its classes and its nodes. */
function lucideSvg(icon: LucideIconInput): string {
  const data = isData(icon) ? icon : typeof icon === 'function' ? (icon as unknown as { icon: LucideIconData }).icon : null;
  const nodes = (data?.node ?? []).map(
    ([tag, attributes]) =>
      `<${tag} ${Object.entries(attributes)
        .filter(([name]) => name !== 'key')
        .map(([name, value]) => `${name}="${value}"`)
        .join(' ')}/>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide${data?.name ? ` lucide-${data.name}` : ''}">${nodes.join('')}</svg>`;
}

/**
 * A component that is the <svg> of one icon, as the registry's Spinner is: it extends this in the
 * copy, where it extends its lucide icon in the registry. One element cannot be a lucide
 * component and another library's drawing by turns, so Lucide is drawn here too, as lucide draws it.
 */
@Directive()
export abstract class PreviewIconHost extends IconDrawing {
  protected abstract readonly ref: NamedIcon;
  private readonly icons = inject(PreviewIcons);

  protected readonly icon = computed(() => (this.icons.library() === 'lucide' ? lucideSvg(this.ref.lucide) : this.icons.data(this.ref.names)));
}
