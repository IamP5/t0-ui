import { Directive, ElementRef, Renderer2, effect, inject, input } from '@angular/core';

// Draws an icon of Tabler, Hugeicons, Phosphor or Remix Icon on an <svg> you write, from the data
// its package ships. None of the four has an Angular component here, so this is the one renderer
// for all of them. Lucide has its own components in @lucide/angular and is not drawn here.
//
//   import { UnfoldMoreIcon } from '@hugeicons/core-free-icons';
//   import IconSelector from '@tabler/icons/outline/selector.svg' with { loader: 'text' };
//   <svg [t0Icon]="IconSelector" class="size-4" />
//
// Each icon is one import, so an app ships only the icons it draws. The <svg> gets what the React
// component of the icon's library gives it, so shadcn's classes size and color it as they do there:
//   Tabler       24px, no fill, a 2px round stroke in currentColor (`tabler-icon tabler-icon-<name>`)
//                createReactComponent.ts and defaultAttributes.ts of @tabler/icons-react 3.34.1
//   Hugeicons    24px, no fill, every node stroked 2px in currentColor, as shadcn's `strokeWidth={2}`
//                HugeiconsIcon.tsx of @hugeicons/react (packages/react of hugeicons/hugeicons)
//   Phosphor     1em, the regular weight, filled in currentColor
//                lib/IconBase.tsx and lib/context.ts of @phosphor-icons/react 2.1.10
//   Remix Icon   24px, filled in currentColor (`remixicon`). The source of @remixicon/react is on
//                no public repository, so this one is not checked against it.
// Each of the first three writes `xmlns` on the <svg>, and so does this.
// The text of any other SVG file is drawn as it is written.
// A class sizes it (`size-4`), and a text color colors it. An attribute you write on the <svg>
// yourself is kept. The icon is hidden from assistive technology unless the <svg> has a `role`,
// a `title` or an `aria-*` attribute.

/** One node of a Hugeicons icon: a tag and its attributes, named as React names them. */
export type IconNode = readonly [tag: string, attributes: Readonly<Record<string, string | number>>];

/** The text of an SVG file, as Tabler, Phosphor and Remix Icon ship an icon, or the nodes Hugeicons exports. */
export type IconData = string | readonly IconNode[];

interface SvgElement {
  readonly tag: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly SvgElement[];
}

interface Drawing {
  readonly attributes: Readonly<Record<string, string>>;
  readonly classes: readonly string[];
  readonly children: readonly SvgElement[];
}

const TAG = /<(\/?)([A-Za-z][\w:-]*)((?:\s+[\w:-]+\s*=\s*"[^"]*")*)\s*(\/?)>/g;
const ATTRIBUTE = /([\w:-]+)\s*=\s*"([^"]*)"/g;

/** The root element of an SVG file. The files of the three libraries hold elements and attributes only. */
function parseSvg(text: string): SvgElement | undefined {
  const root: { children: SvgElement[] } = { children: [] };
  const open: { children: SvgElement[] }[] = [root];
  for (const [, close, tag, attributes, selfClosing] of text.matchAll(TAG)) {
    if (close) {
      if (open.length > 1) open.pop();
      continue;
    }
    const element = { tag, attributes: Object.fromEntries([...attributes.matchAll(ATTRIBUTE)].map(([, name, value]) => [name, value])), children: [] };
    open.at(-1)!.children.push(element);
    if (!selfClosing) open.push(element);
  }
  return root.children.find((element) => element.tag === 'svg');
}

/** Tabler's files start with a path that marks the 24px box and draws nothing. Its React nodes leave out each node of that `d` (.build/build-icons.mjs). */
const isBox = ({ attributes }: SvgElement) => attributes['d'] === 'M0 0h24v24H0z';

function fromSvg(text: string): Drawing {
  const svg = parseSvg(text);
  if (!svg) return { attributes: {}, classes: [], children: [] };
  const { class: className = '', ...written } = svg.attributes;
  const { xmlns: _xmlns, ...attributes } = written;
  // `icon icon-tabler icons-tabler-outline icon-tabler-selector`.
  const tabler = /\bicons-tabler-(outline|filled)\s+icon-tabler-([\w-]+)/.exec(className);
  if (tabler) {
    const filled = tabler[1] === 'filled';
    return {
      attributes: filled ? { ...written, stroke: 'none' } : written,
      classes: ['tabler-icon', `tabler-icon-${tabler[2]}${filled ? '-filled' : ''}`],
      children: svg.children.filter((child) => !isBox(child)),
    };
  }
  // Neither Phosphor nor Remix Icon states a size in its file. Phosphor draws on a 256 grid, and its component is 1em wide.
  if (attributes['width'] === undefined && attributes['viewBox'] === '0 0 256 256') return { attributes: { width: '1em', height: '1em', ...written }, classes: [], children: svg.children };
  if (attributes['width'] === undefined && attributes['viewBox'] === '0 0 24 24') return { attributes: { width: '24', height: '24', ...attributes }, classes: ['remixicon'], children: svg.children };
  // Any other SVG is drawn as it is written.
  return { attributes, classes: className.split(/\s+/).filter(Boolean), children: svg.children };
}

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** As `<HugeiconsIcon icon={…} strokeWidth={2} />` of @hugeicons/react, which is what shadcn writes. */
function fromNodes(nodes: readonly IconNode[]): Drawing {
  const stroke = { stroke: 'currentColor', 'stroke-width': '2' };
  // A node with an opacity is the second tone of an icon, and is drawn first. The comparison is the
  // component's own, so two such nodes come out in its order too.
  const ordered = [...nodes].sort(([, a], [, b]) => (b['opacity'] !== undefined ? 1 : a['opacity'] !== undefined ? -1 : 0));
  return {
    attributes: { xmlns: 'http://www.w3.org/2000/svg', width: '24', height: '24', viewBox: '0 0 24 24', fill: 'none', color: 'currentColor', ...stroke },
    classes: [],
    children: ordered.map(([tag, attributes]) => ({
      tag,
      attributes: {
        ...Object.fromEntries(
          Object.entries(attributes)
            .filter(([name]) => name !== 'key')
            .map(([name, value]) => [kebab(name), String(value)]),
        ),
        ...stroke,
      },
      children: [],
    })),
  };
}

// An icon is parsed once, however many times it is drawn.
const parsed = new Map<string, Drawing>();
const built = new WeakMap<readonly IconNode[], Drawing>();

function drawingOf(data: IconData): Drawing {
  if (typeof data === 'string') {
    let drawing = parsed.get(data);
    if (!drawing) parsed.set(data, (drawing = fromSvg(data)));
    return drawing;
  }
  let drawing = built.get(data);
  if (!drawing) built.set(data, (drawing = fromNodes(data)));
  return drawing;
}

const NAMES_IT = (name: string) => name === 'role' || name === 'title' || (name.startsWith('aria-') && name !== 'aria-hidden');

/**
 * The drawing itself, for a component that is the <svg> of one icon: extend it and give `icon`.
 * `Spinner` does. Everything else writes `<svg [t0Icon]="…">`.
 */
@Directive()
export abstract class IconDrawing {
  /** The icon to draw. Read in an effect, so a signal redraws when it changes. */
  protected abstract readonly icon: () => IconData | null | undefined;

  private readonly host = inject<ElementRef<SVGElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  /** The attributes the <svg> was written with. They are never replaced. */
  private own: ReadonlySet<string> | undefined;
  private drawn: { attributes: string[]; classes: readonly string[]; nodes: unknown[] } = { attributes: [], classes: [], nodes: [] };

  constructor() {
    effect(() => this.draw(this.icon()));
  }

  private draw(data: IconData | null | undefined): void {
    const { host, renderer } = this;
    this.own ??= new Set(host.getAttributeNames());
    for (const node of this.drawn.nodes) renderer.removeChild(host, node);
    for (const name of this.drawn.attributes) renderer.removeAttribute(host, name);
    for (const name of this.drawn.classes) renderer.removeClass(host, name);
    this.drawn = { attributes: [], classes: [], nodes: [] };
    if (!data) return;

    const drawing = drawingOf(data);
    const named = host.getAttributeNames().some(NAMES_IT);
    for (const [name, value] of Object.entries({ ...drawing.attributes, 'aria-hidden': String(!named) })) {
      if (this.own.has(name)) continue;
      renderer.setAttribute(host, name, value);
      this.drawn.attributes.push(name);
    }
    for (const name of drawing.classes) renderer.addClass(host, name);
    this.drawn.classes = drawing.classes;
    for (const child of drawing.children) {
      const node = this.create(child);
      renderer.appendChild(host, node);
      this.drawn.nodes.push(node);
    }
  }

  private create(element: SvgElement): unknown {
    const node: unknown = this.renderer.createElement(element.tag, 'svg');
    for (const [name, value] of Object.entries(element.attributes)) this.renderer.setAttribute(node, name, value);
    for (const child of element.children) this.renderer.appendChild(node, this.create(child));
    return node;
  }
}

@Directive({ selector: 'svg[t0Icon]' })
export class Icon extends IconDrawing {
  /** The data of the icon: an import of the icon's package. Nothing is drawn while it is null. */
  readonly data = input.required<IconData | null | undefined>({ alias: 't0Icon' });

  protected readonly icon = this.data;
}
