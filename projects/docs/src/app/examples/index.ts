import type { Type } from '@angular/core';

export interface Example {
  readonly component: () => Promise<Type<unknown>>;
  readonly source: () => Promise<string>;
}

// The checker types a text import as the module itself.
const text = (module: unknown) => (module as { default: string }).default;

export const examples = {
  accordion: {
    component: () => import('./accordion-demo').then((m) => m.AccordionDemo),
    source: () => import('./accordion-demo', { with: { loader: 'text' } }).then(text),
  },
  badge: {
    component: () => import('./badge-demo').then((m) => m.BadgeDemo),
    source: () => import('./badge-demo', { with: { loader: 'text' } }).then(text),
  },
  button: {
    component: () => import('./button-demo').then((m) => m.ButtonDemo),
    source: () => import('./button-demo', { with: { loader: 'text' } }).then(text),
  },
  card: {
    component: () => import('./card-demo').then((m) => m.CardDemo),
    source: () => import('./card-demo', { with: { loader: 'text' } }).then(text),
  },
  checkbox: {
    component: () => import('./checkbox-demo').then((m) => m.CheckboxDemo),
    source: () => import('./checkbox-demo', { with: { loader: 'text' } }).then(text),
  },
  dialog: {
    component: () => import('./dialog-demo').then((m) => m.DialogDemo),
    source: () => import('./dialog-demo', { with: { loader: 'text' } }).then(text),
  },
  field: {
    component: () => import('./field-demo').then((m) => m.FieldDemo),
    source: () => import('./field-demo', { with: { loader: 'text' } }).then(text),
  },
  input: {
    component: () => import('./input-demo').then((m) => m.InputDemo),
    source: () => import('./input-demo', { with: { loader: 'text' } }).then(text),
  },
  label: {
    component: () => import('./label-demo').then((m) => m.LabelDemo),
    source: () => import('./label-demo', { with: { loader: 'text' } }).then(text),
  },
  menu: {
    component: () => import('./menu-demo').then((m) => m.MenuDemo),
    source: () => import('./menu-demo', { with: { loader: 'text' } }).then(text),
  },
  popover: {
    component: () => import('./popover-demo').then((m) => m.PopoverDemo),
    source: () => import('./popover-demo', { with: { loader: 'text' } }).then(text),
  },
  separator: {
    component: () => import('./separator-demo').then((m) => m.SeparatorDemo),
    source: () => import('./separator-demo', { with: { loader: 'text' } }).then(text),
  },
  switch: {
    component: () => import('./switch-demo').then((m) => m.SwitchDemo),
    source: () => import('./switch-demo', { with: { loader: 'text' } }).then(text),
  },
  tabs: {
    component: () => import('./tabs-demo').then((m) => m.TabsDemo),
    source: () => import('./tabs-demo', { with: { loader: 'text' } }).then(text),
  },
  textarea: {
    component: () => import('./textarea-demo').then((m) => m.TextareaDemo),
    source: () => import('./textarea-demo', { with: { loader: 'text' } }).then(text),
  },
  tooltip: {
    component: () => import('./tooltip-demo').then((m) => m.TooltipDemo),
    source: () => import('./tooltip-demo', { with: { loader: 'text' } }).then(text),
  },
} satisfies Record<string, Example>;

export type ExampleName = keyof typeof examples;

export const exampleNames = Object.keys(examples) as ExampleName[];

export function findExample(name: string): Example | undefined {
  return Object.hasOwn(examples, name) ? examples[name as ExampleName] : undefined;
}
