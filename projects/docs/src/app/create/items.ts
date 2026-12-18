import { VIEWS, viewNames, type ViewName } from '../pages/preview/views';

/** The builder's own page of components, which it drew before it listed the registry's items. */
export const SAMPLE = 'components';
/** The builder's own page of the components that answer a finger. */
export const TOUCH = 'touch';

export type ItemName = ViewName | typeof SAMPLE | typeof TOUCH;

/** Upstream opens on preview-02 and labels it 01. */
export const DEFAULT_ITEM: ItemName = 'preview-02';

export interface ExplorerItem {
  readonly value: ItemName;
  readonly label: string;
}

export interface ExplorerGroup {
  readonly label: string;
  readonly items: readonly ExplorerItem[];
}

const title = (name: string): string =>
  name
    .replace(/-example$/, '')
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

/** The two preview blocks under the numbers upstream's switcher gives them. */
export const PREVIEW_SWITCH: readonly ExplorerItem[] = [
  { value: 'preview-02', label: '01' },
  { value: 'preview', label: '02' },
];

// A block in the switcher goes by its number there, so the list and the switcher name it alike.
const label = (name: ItemName): string => {
  const switched = PREVIEW_SWITCH.find((item) => item.value === name);
  return switched ? `Preview ${switched.label}` : title(name);
};

// The blocks in the switcher come first and in its order, so Preview 01 lists above Preview 02.
const switchOrder = (name: ItemName): number => {
  const index = PREVIEW_SWITCH.findIndex((item) => item.value === name);
  return index === -1 ? PREVIEW_SWITCH.length : index;
};

const ofKind = (kind: 'block' | 'example'): ExplorerItem[] =>
  viewNames
    .filter((name) => VIEWS[name].kind === kind)
    .sort((a, b) => switchOrder(a) - switchOrder(b))
    .map((value) => ({ value, label: label(value) }));

/** Every block and example the registry ships, then the builder's own two pages. */
export const EXPLORER_GROUPS: readonly ExplorerGroup[] = [
  { label: 'Blocks', items: ofKind('block') },
  { label: 'Examples', items: ofKind('example') },
  { label: 'Theme', items: [{ value: SAMPLE, label: 'Components' }, { value: TOUCH, label: 'Touch' }] },
];

export const EXPLORER_ITEMS: ExplorerItem[] = EXPLORER_GROUPS.flatMap((group) => group.items);

export function parseItem(value: string | null | undefined): ItemName {
  return EXPLORER_ITEMS.find((item) => item.value === value)?.value ?? DEFAULT_ITEM;
}
