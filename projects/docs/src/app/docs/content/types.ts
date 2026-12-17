// The shape of a docs page. scripts/gen-docs.ts compiles projects/docs/content/**/*.md into it,
// and the docs layout, code blocks, previews and prose components render it.

/** A page as another page or the sidebar links to it. */
export interface DocLink {
  /** The path under `/docs`, such as `components/button`. The page at `/docs` itself is `index`. */
  readonly slug: string;
  /** The route, such as `/docs/components/button`. */
  readonly url: string;
  readonly title: string;
}

/**
 * One group of the sidebar, in the order of projects/docs/content/meta.json. It lists every planned page.
 * A page with no file yet has a title made from its slug, and `loadDocPage` resolves to null for it.
 */
export interface DocSection {
  readonly id: string;
  readonly title: string;
  readonly pages: readonly DocLink[];
}

/** A heading of the page body. `id` is unique within the page and is the `id` of the element in the `html` node. */
export interface DocHeading {
  readonly id: string;
  readonly depth: 2 | 3 | 4 | 5 | 6;
  /** The heading as plain text, with no markup. */
  readonly text: string;
}

/** A heading with the deeper headings that follow it. */
export interface TocItem {
  readonly id: string;
  readonly text: string;
  readonly items: readonly TocItem[];
}

/**
 * Rendered prose. Bind it as HTML. A heading in it carries its `id` and holds the link to itself, a `<kbd>` is
 * the registry part, and `::image` is an `<img>`: docs/prose/html.ts writes all three.
 */
export interface HtmlNode {
  readonly type: 'html';
  readonly html: string;
}

/** A live example by its name in `examples/index.ts`, from `::preview name="button"`. */
export interface PreviewNode {
  readonly type: 'preview';
  readonly name: string;
  readonly align: 'center' | 'start' | 'end';
  readonly hideCode: boolean;
  /** `rtl` draws the frame's language bar, and the example follows the chosen language. */
  readonly direction: 'ltr' | 'rtl';
  /** Classes for the preview area, which win over the frame's own, such as `h-[450px]` for a demo taller than 288 px. Upstream's `previewClassName`. */
  readonly previewClass: string | null;
  /** The shadcn style the example is drawn in, upstream's `styleName="base-rhea"`. Absent for the registry's own, nova. */
  readonly style?: 'rhea' | 'new-york-v4';
  /** A line of text under the frame, upstream's `caption`. */
  readonly caption: string | null;
  /** Upstream's `type="block"`: a frame with a block's margins and no code, whose caption sits under it as on upstream's sidebar page. */
  readonly block: boolean;
  /** A block's stored picture under `images/blocks/`, drawn in place of the block below `md` as upstream's block preview does. */
  readonly picture?: string;
  /** What the frame's controls act on, in words no other preview of the page uses, such as `preview 2`. */
  readonly label: string;
}

/** The package managers of a command block, in tab order. */
export const PACKAGE_MANAGERS = ['pnpm', 'npm', 'yarn', 'bun'] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

/**
 * Code as every code component takes it. scripts/gen-docs.ts highlights it at build time, scripts/gen-examples.ts
 * does the same for the source of each demo, and
 * `plainCode` in docs/code/plain-code.ts makes the same shape, with no colors, from text a page builds at run time.
 */
export interface HighlightedCode {
  /** The language as the page wrote it, such as `ts`. The icon of a title follows it. */
  readonly lang: string;
  /** The code as written, with no trailing newline. The copy button copies it. */
  readonly text: string;
  /**
   * One entry for each line of `text`: the line as HTML. A token is a `<span>` whose style sets `--shiki-light`
   * and `--shiki-dark`, the colors of the github-light and github-dark themes. Text is escaped. An empty line is ''.
   */
  readonly lines: readonly string[];
}

/** A fenced block, or the source of a registry item from `::source name="button"`. */
export interface CodeNode {
  readonly type: 'code';
  readonly code: HighlightedCode;
  /** A file name or a caption over the code. */
  readonly title: string | null;
  readonly lineNumbers: boolean;
  /** The lines to mark, counted from 1, in order. */
  readonly highlight: readonly number[];
  /** True when the block starts cut to a short height behind an Expand control. */
  readonly collapsed: boolean;
  /** Shows only the first lines, and copies only them. */
  readonly maxLines: number | null;
  /** The same command for each package manager, when the code is an `npm` or `npx` command. The block then draws the package-manager tabs. */
  readonly commands: Readonly<Record<PackageManager, string>> | null;
  /** What the copy button copies, in words no other code block of the page uses, such as `tsconfig.json` or `code 3`. */
  readonly label: string;
}

export interface CodeTab {
  readonly value: string;
  readonly label: string;
  readonly nodes: readonly DocNode[];
}

/** Tabs such as Command and Manual, from `:::code-tabs` with one `:::tab` for each. */
export interface CodeTabsNode {
  readonly type: 'code-tabs';
  readonly tabs: readonly [CodeTab, ...CodeTab[]];
  /** The name of the tab list, in words no other tab list of the page uses, such as `Command or Manual`. */
  readonly label: string;
}

export interface Step {
  /** Inline HTML, drawn as an `<h3>`. A title with an id holds the link to itself, as a heading of the prose does. */
  readonly title: string;
  /**
   * The id of the `<h3>` for a `### Title` step, upstream's `###` in its Steps: it is then in the headings and the
   * table of contents. Null for a `::step Title` step, upstream's `<Step>`, which has no id and is in neither.
   */
  readonly id: string | null;
  readonly nodes: readonly DocNode[];
}

/** Numbered steps, from `:::steps` with one `### Title` or `::step Title` for each. */
export interface StepsNode {
  readonly type: 'steps';
  readonly steps: readonly [Step, ...Step[]];
}

/** A highlighted note, from `:::callout`. */
export interface CalloutNode {
  readonly type: 'callout';
  readonly variant: 'default' | 'info' | 'warning';
  readonly title: string | null;
  /** Classes for the callout, which win over its own, such as `mt-4`. Upstream's `className`. */
  readonly className: string | null;
  /** The icon before the text, upstream's `icon`, with classes for it such as `translate-y-[3px]!`. */
  readonly icon: { readonly name: CalloutIcon; readonly className: string | null } | null;
  readonly nodes: readonly DocNode[];
}

/** The lucide icons a callout can draw, by the name `:::callout icon="..."` gives. */
export const CALLOUT_ICONS = ['info'] as const;
export type CalloutIcon = (typeof CALLOUT_ICONS)[number];

export interface TableColumn {
  /** Inline HTML. */
  readonly html: string;
  readonly align: 'left' | 'center' | 'right' | null;
}

/** A markdown table. Every row has one cell of inline HTML for each column. */
export interface TableNode {
  readonly type: 'table';
  readonly columns: readonly TableColumn[];
  readonly rows: readonly (readonly string[])[];
}

export interface LinkedCard {
  /** A route of this site, such as `/docs/installation`, or a whole URL. */
  readonly href: string;
  readonly title: string;
  /** The logo over the title, as SVG markup from `CARD_ICONS` in docs/prose/html.ts, or null for a card with none. */
  readonly icon: string | null;
  /** A line under the title, as upstream's AI Elements cards carry. A card with one is left-aligned and smaller. */
  readonly description?: string;
}

/** A grid of cards that each link to a page, from `:::linked-cards` with one `::linked-card href="..." title="..." [icon="..."] [description="..."]` for each. */
export interface LinkedCardsNode {
  readonly type: 'linked-cards';
  readonly cards: readonly [LinkedCard, ...LinkedCard[]];
}

/** A link to every page of the Components section, from `::components-list`. `new` lists only the new ones. */
export interface ComponentsListNode {
  readonly type: 'components-list';
  readonly variant: 'all' | 'new';
}

export type DocNode = HtmlNode | PreviewNode | CodeNode | CodeTabsNode | StepsNode | CalloutNode | TableNode | LinkedCardsNode | ComponentsListNode;

export interface DocPage extends DocLink {
  readonly description: string;
  /** The links under the title of a component page. */
  readonly links: { readonly doc: string | null; readonly api: string | null };
  readonly nodes: readonly DocNode[];
  /** Every heading in page order. */
  readonly headings: readonly DocHeading[];
  /** The headings nested by depth. */
  readonly toc: readonly TocItem[];
  /** The page before this one in meta.json that has a file. */
  readonly previous: DocLink | null;
  readonly next: DocLink | null;
  /** The page as markdown, for Copy Page: the title, the description, then the body as written. */
  readonly markdown: string;
}
