// jsdom has no layout and no SVG text measuring, and Unovis reads both before it draws. This stub
// gives every element a 400 by 250 box and every SVG text a zero length, which is enough for
// `t0ChartContainer` to call its factory and for Unovis to write its marks.
//
// Installs, in a `beforeAll`:  HTMLElement.prototype.clientWidth   -> 400
//                              HTMLElement.prototype.clientHeight  -> 250
//                              SVGElement.prototype.getComputedTextLength -> 0
//                              SVGElement.prototype.getBBox        -> a box of zeros
// Restores, in an `afterAll`:  the four values it found.
// Sizes: none to choose. Every caller draws in the same 400 by 250 box.
//
// Not covered: real layout and real paint. Where a mark or a tick sits, how wide a label is, the
// tooltip under the pointer (jsdom has no hit testing), colors, and a resize. Use `pnpm parity`
// for those.
//
// Never shipped: the registry build reads src/ui and src/lib only.

const CHART_LAYOUT = { width: 400, height: 250 } as const;

/**
 * Call at the top of a spec file, or inside one `describe` to keep the rest of the file without
 * a size. It registers its own `beforeAll` and `afterAll`.
 */
export function stubChartLayout(): void {
  const html = HTMLElement.prototype;
  const svg = SVGElement.prototype as unknown as Record<string, unknown>;
  const saved = {
    width: Object.getOwnPropertyDescriptor(html, 'clientWidth'),
    height: Object.getOwnPropertyDescriptor(html, 'clientHeight'),
    length: svg['getComputedTextLength'],
    box: svg['getBBox'],
  };
  beforeAll(() => {
    Object.defineProperty(html, 'clientWidth', { configurable: true, get: () => CHART_LAYOUT.width });
    Object.defineProperty(html, 'clientHeight', { configurable: true, get: () => CHART_LAYOUT.height });
    svg['getComputedTextLength'] = () => 0;
    svg['getBBox'] = () => ({ x: 0, y: 0, width: 0, height: 0 });
  });
  afterAll(() => {
    for (const [key, descriptor] of [['clientWidth', saved.width], ['clientHeight', saved.height]] as const)
      if (descriptor) Object.defineProperty(html, key, descriptor);
      else delete (html as unknown as Record<string, unknown>)[key];
    svg['getComputedTextLength'] = saved.length;
    svg['getBBox'] = saved.box;
  });
}
