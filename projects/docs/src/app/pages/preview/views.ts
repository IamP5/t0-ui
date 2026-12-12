import type { Type } from '@angular/core';

export interface View {
  readonly kind: 'block' | 'example';
  /** A dynamic import, so a block or an example ships in its own chunk and loads when it is drawn. */
  readonly load: () => Promise<Type<unknown>>;
}

/** Every block and example a bare route can draw, under the name of its registry item. */
export const VIEWS = {
  'dashboard-01': { kind: 'block', load: () => import('@/blocks/dashboard-01/index').then((m) => m.Dashboard01) },
  preview: { kind: 'block', load: () => import('@/blocks/preview/index').then((m) => m.Preview) },
  'preview-02': { kind: 'block', load: () => import('@/blocks/preview-02/index').then((m) => m.Preview02) },
  'button-example': { kind: 'example', load: () => import('@/examples/button-example').then((m) => m.ButtonExample) },
  'dialog-example': { kind: 'example', load: () => import('@/examples/dialog-example').then((m) => m.DialogExample) },
  'dropdown-menu-example': {
    kind: 'example',
    load: () => import('@/examples/dropdown-menu-example').then((m) => m.DropdownMenuExample),
  },
  'select-example': { kind: 'example', load: () => import('@/examples/select-example').then((m) => m.SelectExample) },
  'tabs-example': { kind: 'example', load: () => import('@/examples/tabs-example').then((m) => m.TabsExample) },
  'tooltip-example': { kind: 'example', load: () => import('@/examples/tooltip-example').then((m) => m.TooltipExample) },
} satisfies Record<string, View>;

export type ViewName = keyof typeof VIEWS;

export const viewNames = Object.keys(VIEWS) as ViewName[];

/** The six examples in the order shadcn's sink stacks them. */
export const exampleNames = viewNames.filter((name) => VIEWS[name].kind === 'example');

export function findView(name: string): View | undefined {
  return Object.hasOwn(VIEWS, name) ? VIEWS[name as ViewName] : undefined;
}
