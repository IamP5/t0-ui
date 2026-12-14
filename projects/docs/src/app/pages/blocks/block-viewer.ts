import { Location, NgTemplateOutlet } from '@angular/common';
import { Component, DOCUMENT, DestroyRef, computed, effect, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideCheck,
  LucideChevronRight,
  LucideFile,
  LucideFolder,
  LucideFullscreen,
  LucideMonitor,
  LucideRotateCw,
  LucideSmartphone,
  LucideTablet,
  LucideTerminal,
} from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import { CodeBlockCopyButton } from '@/components/ui/code-block/code-block';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import { Resizable, ResizableHandle, ResizablePanel } from '@/components/ui/resizable/resizable';
import { Separator } from '@/components/ui/separator/separator';
import {
  Sidebar,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarProvider,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { Highlighter } from '@/lib/highlighter';
import { lazy } from '../../shell/lazy';
import { cn } from '@/lib/utils';
import { CodeLines } from '../../docs/code/code-lines';
import { languageIcon } from '../../docs/code/language-icon';
import { CHROME_BUTTON } from '../../site/config';
import { SiteIcon, v0Icon } from '../../site/icons';
import { highlightedCode } from './block-code';
import { BlockFrame, viewPath } from './block-frame';
import { entryTarget, fileTree, loadBlockFiles } from './block-files';
import { installCommand, picturePath, type Block } from './blocks';

type View = 'preview' | 'code';

/** The share of the row the preview takes under each viewport toggle, in percent. Upstream's values. */
const VIEWPORTS = [
  { size: 100, label: 'Desktop' },
  { size: 60, label: 'Tablet' },
  { size: 30, label: 'Mobile' },
] as const;

const COPIED_MS = 2000;

// Upstream's row of the file tree. Its fill replaces the sidebar's accent in every state.
const TREE_ROW = cn(
  'rounded-none pl-(--index) whitespace-nowrap hover:bg-muted-foreground/15 focus:bg-muted-foreground/15 focus-visible:bg-muted-foreground/15 active:bg-muted-foreground/15 data-active:bg-muted-foreground/15',
);

// Upstream's BlockViewer: one block with its toolbar, its preview in a frame that can be made
// narrower, and its files. Under `lg` it is a picture of the block and nothing else.
@Component({
  selector: 'docs-block-viewer',
  imports: [
    BlockFrame,
    Button,
    ButtonPrimitive,
    CodeBlockCopyButton,
    CodeLines,
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideCheck,
    LucideChevronRight,
    LucideFile,
    LucideFolder,
    LucideFullscreen,
    LucideMonitor,
    LucideRotateCw,
    LucideSmartphone,
    LucideTablet,
    LucideTerminal,
    NgTemplateOutlet,
    Resizable,
    ResizableHandle,
    ResizablePanel,
    RouterLink,
    Separator,
    Sidebar,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarProvider,
    SiteIcon,
    Tabs,
    TabsList,
    TabsTab,
    ToggleGroup,
    ToggleGroupItem,
  ],
  host: {
    '[id]': 'block().name',
    '[attr.data-view]': 'view()',
    '[style.--height]': '(block().height ?? 930) + "px"',
    class: 'group/block-view-wrapper flex min-w-0 scroll-mt-24 flex-col-reverse items-stretch gap-4 overflow-hidden md:flex-col',
  },
  template: `
    <div data-slot="block-viewer-toolbar" class="hidden w-full items-center gap-2 pl-2 md:pr-6 lg:flex">
      <div t0Tabs [value]="view()" (valueChange)="show($event)">
        <div t0TabsList [attr.aria-label]="'View of ' + label()" class="grid h-8! grid-cols-2 items-center rounded-lg p-1 *:data-[slot=tabs-indicator]:rounded-sm">
          <button t0TabsTab value="preview" class="h-6 rounded-sm px-2 py-1 text-xs">Preview</button>
          <button t0TabsTab value="code" class="h-6 rounded-sm px-2 py-1 text-xs">Code</button>
        </div>
      </div>
      <div t0Separator orientation="vertical" class="mx-2 h-4! self-center"></div>
      <a
        uiButton
        [routerLink]="[]"
        [fragment]="block().name"
        class="flex-1 text-center text-sm font-medium underline-offset-2 hover:underline md:flex-auto md:text-left"
        >{{ heading() }}</a
      >
      <div class="ml-auto flex items-center gap-2">
        <div class="h-8 items-center gap-1.5 rounded-md border p-[3px] shadow-none">
          <div
            t0ToggleGroup
            [attr.aria-label]="'Viewport of ' + label()"
            [value]="viewport()"
            [deselectable]="false"
            [spacing]="0"
            (valueChange)="resize($event)"
            class="gap-1 rounded-md"
          >
            @for (option of viewports; track option.size) {
              <button
                t0ToggleGroupItem
                [value]="'' + option.size"
                [title]="option.label"
                [attr.aria-label]="option.label + ' width for ' + label()"
                class="size-6! min-w-0 rounded-sm! p-0"
              >
                @switch (option.size) {
                  @case (100) {
                    <svg lucideMonitor />
                  }
                  @case (60) {
                    <svg lucideTablet />
                  }
                  @default {
                    <svg lucideSmartphone />
                  }
                }
              </button>
            }
            <div t0Separator orientation="vertical" class="h-4! self-center"></div>
            <a t0Button size="icon" variant="ghost" [class]="toolButton" title="Open in New Tab" [href]="viewHref()" target="_blank" rel="noopener noreferrer">
              <span class="sr-only">Open {{ label() }} in New Tab</span>
              <svg lucideFullscreen />
            </a>
            <div t0Separator orientation="vertical" class="h-4! self-center"></div>
            <button t0Button size="icon" variant="ghost" [class]="toolButton" title="Refresh Preview" (action)="frame.reload()">
              <svg lucideRotateCw />
              <span class="sr-only">Refresh {{ label() }}</span>
            </button>
          </div>
        </div>
        <div t0Separator orientation="vertical" class="mx-1 h-4! self-center"></div>
        <button
          t0Button
          variant="outline"
          size="sm"
          [class]="commandButton"
          [attr.aria-label]="'Copy the command that adds ' + label()"
          [title]="command()"
          (action)="copyCommand()"
        >
          @if (copied()) {
            <svg lucideCheck />
          } @else {
            <svg lucideTerminal />
          }
          <!--
            Upstream's label is "npx shadcn add <name>", and this one names the registry too, which makes it wider. The
            label keeps the box of upstream's text, which the hidden copy sets, so the title has upstream's room, and the
            command is cut with an ellipsis. The title holds it whole, and the button copies it whole.
          -->
          <span class="relative min-w-0">
            <span class="invisible" aria-hidden="true">npx shadcn add {{ block().name }}</span>
            <span class="absolute inset-0 truncate">npx shadcn add &#64;t0/{{ block().name }}</span>
          </span>
        </button>
        <div t0Separator orientation="vertical" class="mx-1 h-4! self-center"></div>
        <!--
          Upstream's OpenInV0Button. v0 opens React registry items, and these blocks are Angular, so the button keeps
          upstream's look and is a plain link to v0.dev, in a new tab.
        -->
        <a t0Button size="sm" [class]="v0Button" href="https://v0.dev" target="_blank" rel="noopener noreferrer" [attr.aria-label]="'Open in v0 for ' + label() + ', in a new tab'">
          Open in <svg [siteIcon]="v0" class="size-5" />
        </a>
      </div>
    </div>

    <div data-slot="block-viewer-view" class="hidden group-data-[view=code]/block-view-wrapper:hidden md:h-(--height) lg:flex">
      <div class="relative grid w-full gap-4">
        <div
          class="absolute inset-0 right-4 [background-image:radial-gradient(#d4d4d4_1px,transparent_1px)] [background-size:20px_20px] dark:[background-image:radial-gradient(#404040_1px,transparent_1px)]"
        ></div>
        <div
          t0Resizable
          [(layout)]="layout"
          class="group/panels relative z-10 after:absolute after:inset-0 after:right-3 after:z-0 after:rounded-xl after:bg-surface/50"
        >
          <div t0ResizablePanel [minSize]="30" class="relative aspect-[4/2.5] h-(--height) overflow-hidden rounded-lg border bg-background md:aspect-auto md:rounded-xl">
            <!-- A frame takes the pointer from the page, so a drag over it would stop. -->
            <iframe
              #frame="docsBlockFrame"
              [docsBlockFrame]="block().name"
              [shown]="wide()"
              [title]="'Preview of ' + label()"
              [height]="block().height ?? 930"
              loading="lazy"
              class="scrollbar-none relative z-20 w-full bg-background group-has-data-dragging/panels:pointer-events-none"
            ></iframe>
          </div>
          <div
            t0ResizableHandle
            [attr.aria-label]="'Resize ' + label()"
            class="relative hidden w-3 bg-transparent p-0 after:absolute after:top-1/2 after:right-0 after:h-8 after:w-[6px] after:translate-x-[-1px] after:-translate-y-1/2 after:rounded-full after:bg-border after:transition-all hover:after:h-10 md:block"
          ></div>
          <div t0ResizablePanel [minSize]="0"></div>
        </div>
      </div>
    </div>

    <div
      data-slot="block-viewer-code"
      class="mr-[14px] flex overflow-hidden rounded-xl border bg-code text-code-foreground group-data-[view=preview]/block-view-wrapper:hidden md:h-(--height)"
    >
      <div class="scrollbar-none w-72 overflow-y-auto">
        <div t0SidebarProvider class="flex min-h-full! flex-col border-r">
          <div t0Sidebar collapsible="none" [attr.aria-label]="'Files of ' + label()" class="w-full flex-1">
            <div t0SidebarGroupLabel class="h-12 rounded-none border-b px-4 text-sm">Files</div>
            <div t0SidebarGroup class="p-0">
              <div t0SidebarGroupContent>
                <ul t0SidebarMenu class="translate-x-0 gap-1.5">
                  @for (node of tree(); track node.name) {
                    <ng-container *ngTemplateOutlet="row; context: { $implicit: node, depth: 1 }" />
                  }
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figure data-rehype-pretty-code-figure class="mx-0! mt-0 flex min-w-0 flex-1 flex-col rounded-xl border-none text-[length:var(--text-sm)]">
        @if (file(); as file) {
          <figcaption
            class="flex h-12 shrink-0 items-center gap-2 border-b px-4 py-2 text-code-foreground [&_svg]:size-4 [&_svg]:text-code-foreground [&_svg]:opacity-70"
            data-language="ts"
          >
            <svg [siteIcon]="icon" class="fill-foreground" />
            {{ file.target }}
            <div class="ml-auto flex items-center gap-2">
              <button
                t0CodeBlockCopyButton
                size="icon"
                [value]="file.text"
                [aria-label]="'Copy ' + file.target"
                [class]="copyButton"
              ></button>
            </div>
          </figcaption>
          <div class="scrollbar-none overflow-y-auto">
            <pre data-language="ts" class="scrollbar-none min-w-0 overflow-x-auto py-3.5 outline-none"><code [docsCodeLines]="code()" lineNumbers></code></pre>
          </div>
        } @else if (files.error()) {
          <p role="alert" class="p-6 text-sm text-muted-foreground">The files of {{ block().name }} did not load. Reload the page to try again.</p>
        }
      </figure>
    </div>

    <div data-slot="block-viewer-mobile" class="flex flex-col gap-2 lg:hidden">
      <div class="flex items-center gap-2 px-2">
        <div class="line-clamp-1 text-sm font-medium">{{ block().description }}</div>
        <div class="ml-auto shrink-0 font-mono text-xs text-muted-foreground">{{ block().name }}</div>
      </div>
      <div class="overflow-hidden rounded-xl border">
        @if (block().picture) {
          <!-- Upstream's stored picture of the block at 1440 by 900, one for each color scheme. -->
          <img
            [src]="picture('light')"
            [alt]="block().name"
            [attr.data-block]="block().name"
            width="1440"
            height="900"
            loading="lazy"
            decoding="async"
            class="object-cover dark:hidden"
          />
          <img
            [src]="picture('dark')"
            [alt]="block().name"
            [attr.data-block]="block().name"
            width="1440"
            height="900"
            loading="lazy"
            decoding="async"
            class="hidden object-cover dark:block"
          />
        } @else {
          <!-- Upstream has no picture of this block. This is the block itself at that size, scaled to the box and not operable. -->
          <div class="@container relative aspect-[1440/900]">
            <iframe
              [docsBlockFrame]="block().name"
              [shown]="!wide()"
              [title]="'Picture of ' + label()"
              loading="lazy"
              inert
              tabindex="-1"
              class="absolute top-0 left-0 h-[900px] w-[1440px] max-w-none origin-top-left [transform:scale(tan(atan2(100cqw,1440px)))]"
            ></iframe>
          </div>
        }
      </div>
    </div>

    <ng-template #row let-node let-depth="depth">
      <li t0SidebarMenuItem>
        @if (node.children) {
          <div t0Collapsible defaultOpen class="group/collapsible">
            <button
              t0CollapsibleTrigger
              data-sidebar="menu-button"
              data-size="default"
              [class]="folderRow"
              [style.--index]="depth * (depth === 1 ? 1 : 1.2) + 'rem'"
            >
              <svg lucideChevronRight class="transition-transform group-data-open/collapsible:rotate-90" />
              <svg lucideFolder />
              <span>{{ node.name }}</span>
            </button>
            <div t0CollapsiblePanel>
              <ul t0SidebarMenuSub class="m-0 w-full translate-x-0 border-none p-0">
                @for (child of node.children; track child.name) {
                  <ng-container *ngTemplateOutlet="row; context: { $implicit: child, depth: depth + 1 }" />
                }
              </ul>
            </div>
          </div>
        } @else {
          <button
            t0SidebarMenuButton
            [isActive]="node.path === file()?.target"
            [class]="treeRow"
            [style.--index]="depth * (depth === 2 ? 1.2 : 1.3) + 'rem'"
            (action)="activeTarget.set(node.path)"
          >
            <svg lucideChevronRight class="invisible" />
            <svg lucideFile class="h-4 w-4" />
            <span>{{ node.name }}</span>
          </button>
        }
      </li>
    </ng-template>
  `,
})
export class BlockViewer {
  readonly block = input.required<Block>();

  readonly #highlighter = inject(Highlighter);
  readonly #location = inject(Location);
  // Tailwind's lg, where the viewer turns from a picture of the block into the block with its toolbar.
  readonly #lg = inject(DOCUMENT).defaultView!.matchMedia('(min-width: 64rem)');

  protected readonly wide = signal(this.#lg.matches);
  protected readonly viewports = VIEWPORTS;
  protected readonly treeRow = TREE_ROW;
  // A folder is a collapsible trigger, which cannot also be a menu button, so it takes the look as classes.
  protected readonly folderRow = cn(sidebarMenuButtonVariants(), TREE_ROW);
  protected readonly toolButton = cn(CHROME_BUTTON, 'size-6 rounded-sm p-0');
  protected readonly commandButton = cn(CHROME_BUTTON, 'h-8 w-fit gap-1 border px-2 text-sm shadow-none');
  protected readonly copyButton = cn(CHROME_BUTTON, 'size-7');
  // Upstream's new-york-v4 Button at size sm with h-[1.8rem] gap-1, which draws no border.
  protected readonly v0Button = cn(CHROME_BUTTON, 'h-[1.8rem] gap-1 px-2.5 text-sm hover:bg-primary/90');
  protected readonly v0 = v0Icon;
  protected readonly icon = languageIcon('ts')!;

  protected readonly view = signal<View>('preview');
  /** The preview's share of the row and the empty share beside it, in percent. */
  protected readonly layout = signal<number[]>([100, 0]);
  protected readonly viewport = computed(() => {
    const [size] = this.layout();
    return VIEWPORTS.filter((option) => Math.abs(option.size - size) < 0.5).map((option) => `${option.size}`);
  });
  protected readonly copied = signal(false);

  protected picture(scheme: 'light' | 'dark'): string {
    return this.#location.prepareExternalUrl(picturePath(this.block().name, scheme));
  }

  protected readonly viewHref = computed(() => this.#location.prepareExternalUrl(viewPath(this.block().name)));
  // What tells this viewer's controls from the next one's. A bare name would not: "preview" is inside "preview-02".
  protected readonly label = computed(() => `the ${this.block().name} block`);
  protected readonly command = computed(() => installCommand(this.block().name));
  protected readonly heading = computed(() => this.block().description.replace(/\.$/, ''));

  // The files load when the code view first opens, and stay.
  readonly #wantsFiles = linkedSignal<View, boolean>({
    source: this.view,
    computation: (view, previous) => view === 'code' || (previous?.value ?? false),
  });
  protected readonly files = resource({
    params: () => (this.#wantsFiles() ? this.block().name : undefined),
    loader: ({ params: name }) => lazy(() => loadBlockFiles(name)),
  });
  protected readonly tree = computed(() => fileTree((this.files.value() ?? []).map((file) => file.target)));
  protected readonly activeTarget = linkedSignal(() => entryTarget(this.block().name));
  protected readonly file = computed(() => this.files.value()?.find((file) => file.target === this.activeTarget()));

  // The registry's highlighter loads shiki the first time a file is shown. Until it answers, and if
  // it cannot, the file is drawn with no colors.
  readonly #highlighted = resource({
    params: () => this.file(),
    loader: async ({ params: file }) =>
      highlightedCode(file.text, await lazy(() => this.#highlighter.highlight(file.text, 'typescript')).catch(() => null)),
  });
  protected readonly code = computed(() => this.#highlighted.value() ?? highlightedCode(this.file()?.text ?? '', null));

  constructor() {
    const update = () => this.wide.set(this.#lg.matches);
    this.#lg.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => this.#lg.removeEventListener('change', update));
    effect((onCleanup) => {
      if (!this.copied()) return;
      const timeout = setTimeout(() => this.copied.set(false), COPIED_MS);
      onCleanup(() => clearTimeout(timeout));
    });
  }

  protected show(view: unknown): void {
    if (view === 'preview' || view === 'code') this.view.set(view);
  }

  protected resize(pressed: readonly unknown[]): void {
    const size = Number(pressed[0]);
    if (!size) return;
    this.view.set('preview');
    this.layout.set([size, 100 - size]);
  }

  // As upstream, the check shows only once the text is on the clipboard. A refused write is no error.
  protected async copyCommand(): Promise<void> {
    try {
      await navigator.clipboard.writeText(installCommand(this.block().name));
      this.copied.set(true);
    } catch {
      this.copied.set(false);
    }
  }
}
