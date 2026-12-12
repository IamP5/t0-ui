import type { SiteIconData } from '../../../site/icons';

// The Tabler outlines upstream's examples/rtl draws, which lucide draws differently.
const tabler = (...paths: string[]): SiteIconData => ({ viewBox: '0 0 24 24', stroke: true, paths });

export const tablerInfoCircle = tabler('M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0', 'M12 9h.01', 'M11 12h1v4h1');
export const tablerPlus = tabler('M12 5l0 14', 'M5 12l14 0');
export const tablerMinus = tabler('M5 12l14 0');
export const tablerChevronDown = tabler('M6 9l6 6l6 -6');
export const tablerCheck = tabler('M5 12l5 5l10 -10');
export const tablerStar = tabler(
  'M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z',
);
export const tablerAt = tabler('M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', 'M16 12v1.5a2.5 2.5 0 0 0 5 0v-1.5a9 9 0 1 0 -5.5 8.28');
export const tablerPaperclip = tabler('M15 7l-6.5 6.5a1.5 1.5 0 0 0 3 3l6.5 -6.5a3 3 0 0 0 -6 -6l-6.5 6.5a4.5 4.5 0 0 0 9 9l6.5 -6.5');
export const tablerWorld = tabler(
  'M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0',
  'M3.6 9h16.8',
  'M3.6 15h16.8',
  'M11.5 3a17 17 0 0 0 0 18',
  'M12.5 3a17 17 0 0 1 0 18',
);
export const tablerArrowUp = tabler('M12 5l0 14', 'M18 11l-6 -6', 'M6 11l6 -6');
export const tablerApps = tabler(
  'M4 4m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z',
  'M4 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z',
  'M14 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z',
  'M14 7l6 0',
  'M17 4l0 6',
);
export const tablerCircleDashedPlus = tabler(
  'M8.56 3.69a9 9 0 0 0 -2.92 1.95',
  'M3.69 8.56a9 9 0 0 0 -.69 3.44',
  'M3.69 15.44a9 9 0 0 0 1.95 2.92',
  'M8.56 20.31a9 9 0 0 0 3.44 .69',
  'M15.44 20.31a9 9 0 0 0 2.92 -1.95',
  'M20.31 15.44a9 9 0 0 0 .69 -3.44',
  'M20.31 8.56a9 9 0 0 0 -1.95 -2.92',
  'M15.44 3.69a9 9 0 0 0 -3.44 -.69',
  'M9 12h6',
  'M12 9v6',
);
export const tablerBook = tabler(
  'M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0',
  'M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0',
  'M3 6l0 13',
  'M12 6l0 13',
  'M21 6l0 13',
);
export const tablerX = tabler('M18 6l-12 12', 'M6 6l12 12');
