// The prose elements that are plain HTML: scripts/gen-docs.ts writes them into an `html` node at
// build time, so they need no component. Their classes are written here, in a file Tailwind scans,
// because it does not scan the generated pages.

export const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Upstream's HeadingAnchor: the content of a heading as a link to the heading, with a "#" that
 * shows on hover. `href` is the page's route and the heading's id, such as `/docs/installation#theme`.
 * A bare `#theme` would resolve against the `<base href="/">` of the app and leave the page.
 * `html` is inline HTML.
 */
export const headingAnchor = (href: string, html: string) =>
  `<a class="group no-underline" href="${escapeHtml(href)}">` +
  `<span class="underline-offset-4 group-hover:underline">${html}</span>` +
  `<span aria-hidden="true" class="ml-2 text-muted-foreground opacity-0 group-hover:opacity-100">#</span></a>`;

/**
 * The opening tag of a `<kbd>` as the registry's Kbd part draws it. A directive cannot sit on an element
 * inside bound HTML, so the tag is written out, and html.spec.ts fails when it and the part differ.
 */
export const KBD_OPEN =
  '<kbd data-slot="kbd" class="pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground select-none in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 [&amp;_svg:not([class*=\'size-\'])]:size-3">';

export interface ProseImage {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

/** Upstream's Image. The width and the height keep the space of the image while it loads. */
export const imageHtml = ({ src, alt, width, height }: ProseImage) =>
  `<img class="mt-6 rounded-2xl border" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async">`;
