import type { Type } from '@angular/core';

export interface View {
  readonly kind: 'block' | 'example';
  /** A dynamic import, so a block or an example ships in its own chunk and loads when it is drawn. */
  readonly load: () => Promise<Type<unknown>>;
}

/** Every block and example a bare route can draw, under the name of its registry item. */
export const VIEWS = {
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
  'sidebar-09': { kind: 'block', load: () => import('@/blocks/sidebar-09/index').then((m) => m.Sidebar09) },
  'sidebar-10': { kind: 'block', load: () => import('@/blocks/sidebar-10/index').then((m) => m.Sidebar10) },
  'sidebar-11': { kind: 'block', load: () => import('@/blocks/sidebar-11/index').then((m) => m.Sidebar11) },
  'sidebar-12': { kind: 'block', load: () => import('@/blocks/sidebar-12/index').then((m) => m.Sidebar12) },
  'sidebar-13': { kind: 'block', load: () => import('@/blocks/sidebar-13/index').then((m) => m.Sidebar13) },
  'sidebar-14': { kind: 'block', load: () => import('@/blocks/sidebar-14/index').then((m) => m.Sidebar14) },
  'sidebar-15': { kind: 'block', load: () => import('@/blocks/sidebar-15/index').then((m) => m.Sidebar15) },
  'sidebar-16': { kind: 'block', load: () => import('@/blocks/sidebar-16/index').then((m) => m.Sidebar16) },
} satisfies Record<string, View>;

export type ViewName = keyof typeof VIEWS;

export const viewNames = Object.keys(VIEWS) as ViewName[];

/** The six examples in the order shadcn's sink stacks them. */
export const exampleNames = viewNames.filter((name) => VIEWS[name].kind === 'example');

export function findView(name: string): View | undefined {
  return Object.hasOwn(VIEWS, name) ? VIEWS[name as ViewName] : undefined;
}
