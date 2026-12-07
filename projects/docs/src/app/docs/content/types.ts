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

/** Rendered prose. A heading in it carries its `id`. Bind it as HTML. */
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
}

/** Code written in the page, or the source of a registry item that the renderer looks up by name. */
export type CodeSource =
  | { readonly kind: 'inline'; readonly lang: string; readonly code: string }
  | { readonly kind: 'registry'; readonly name: string };

/** A fenced block, or `::source name="button"`. */
export interface CodeNode {
  readonly type: 'code';
  readonly source: CodeSource;
  readonly title: string | null;
  readonly lineNumbers: boolean;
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
}

export interface Step {
  /** Inline HTML. A step title is not a heading, so it has no id and is not in the table of contents. */
  readonly title: string;
  readonly nodes: readonly DocNode[];
}

/** Numbered steps, from `:::steps` with one `::step Title` for each. */
export interface StepsNode {
  readonly type: 'steps';
  readonly steps: readonly [Step, ...Step[]];
}

/** A highlighted note, from `:::callout`. */
export interface CalloutNode {
  readonly type: 'callout';
  readonly variant: 'default' | 'info' | 'warning';
  readonly title: string | null;
  readonly nodes: readonly DocNode[];
}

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

export type DocNode = HtmlNode | PreviewNode | CodeNode | CodeTabsNode | StepsNode | CalloutNode | TableNode;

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
