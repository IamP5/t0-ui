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
  '<kbd data-slot="kbd" class="pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground select-none motion-morph [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] data-pressed:translate-y-[calc(1px*var(--motion-movement))] data-pressed:inset-ring in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 [&amp;_svg:not([class*=\'size-\'])]:size-3">';

export interface ProseImage {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

/** Upstream's Image. The width and the height keep the space of the image while it loads. */
export const imageHtml = ({ src, alt, width, height }: ProseImage) =>
  `<img class="mt-6 rounded-2xl border" src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async">`;

const cardIcon = (viewBox: string, paint: string, paths: string) =>
  `<svg aria-hidden="true" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" class="size-10" ${paint}>${paths}</svg>`;
const LUCIDE = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

/**
 * The logos and icons a `::linked-card icon="..."` draws over its title, as upstream's LinkedCard holds a logo.
 * The Angular logo is the official mark that https://angular.dev/press-kit draws, in currentColor as upstream draws
 * its framework logos, and the same one the Angular card of the installation page draws. The others are Lucide icons.
 */
export const CARD_ICONS: Readonly<Record<string, string>> = {
  angular: cardIcon('0 0 223 236', 'fill="currentColor"', '<path d="m222.077 39.192-8.019 125.923L137.387 0l84.69 39.192Zm-53.105 162.825-57.933 33.056-57.934-33.056 11.783-28.556h92.301l11.783 28.556ZM111.039 62.675l30.357 73.803H80.681l30.358-73.803ZM7.937 165.115 0 39.192 84.69 0 7.937 165.115Z"/>'),
  'clipboard-list': cardIcon(
    '0 0 24 24',
    LUCIDE,
    '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
  ),
  'file-input': cardIcon(
    '0 0 24 24',
    LUCIDE,
    '<path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M2 15h10"/><path d="m9 18 3-3-3-3"/>',
  ),
};
