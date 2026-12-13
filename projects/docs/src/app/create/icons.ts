import type { SiteIconData } from '../site/icons';
import type { PickerIcon } from './builder';

// The marks upstream's customizer draws inline. Hugeicons is not installed, so its two are written out.

/** Hugeicons' Menu09Icon, of the Menu row at the top of the card. */
export const menuIcon: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M4 8.5L20 8.5', 'M4 15.5L20 15.5'] };

/** Upstream's Icons.v0. */
export const v0Icon: SiteIconData = {
  viewBox: '0 0 40 20',
  paths: [
    'M23.3919 0H32.9188C36.7819 0 39.9136 3.13165 39.9136 6.99475V16.0805H36.0006V6.99475C36.0006 6.90167 35.9969 6.80925 35.9898 6.71766L26.4628 16.079C26.4949 16.08 26.5272 16.0805 26.5595 16.0805H36.0006V19.7762H26.5595C22.6964 19.7762 19.4788 16.6139 19.4788 12.7508V3.68923H23.3919V12.7508C23.3919 12.9253 23.4054 13.0977 23.4316 13.2668L33.1682 3.6995C33.0861 3.6927 33.003 3.68923 32.9188 3.68923H23.3919V0Z',
    'M13.7688 19.0956L0 3.68759H5.53933L13.6231 12.7337V3.68759H17.7535V17.5746C17.7535 19.6705 15.1654 20.6584 13.7688 19.0956Z',
  ],
};

const stroked = (...paths: string[]): SiteIconData => ({ viewBox: '0 0 24 24', stroke: true, paths });

/** One mark per row that ends in an icon. The last three are lucide's layers, a-large-small and wind, for rows upstream does not have. */
export const PICKER_ICONS: Readonly<Record<PickerIcon, SiteIconData>> = {
  // registry/styles.tsx, rhea.
  style: stroked('M3 12C3 9.79086 4.79086 8 7 8H17C19.2091 8 21 9.79086 21 12C21 14.2091 19.2091 16 17 16H7C4.79086 16 3 14.2091 3 12Z'),
  // icon-library-picker.tsx, lucide.
  icons: stroked('M14 12a4 4 0 0 0-8 0 8 8 0 1 0 16 0 11.97 11.97 0 0 0-4-8.944', 'M10 12a4 4 0 0 0 8 0 8 8 0 1 0-16 0 11.97 11.97 0 0 0 4.063 9'),
  // radius-picker.tsx. The page turns it a quarter, as upstream does.
  radius: stroked('M4 20v-5C4 8.925 8.925 4 15 4h5'),
  // Hugeicons' Menu02Icon.
  menu: stroked('M4 5L20 5', 'M4 12L20 12', 'M4 19L20 19'),
  // accent-picker.tsx.
  'menu-accent': stroked(
    'M19 12.1294L12.9388 18.207C11.1557 19.9949 10.2641 20.8889 9.16993 20.9877C8.98904 21.0041 8.80705 21.0041 8.62616 20.9877C7.53195 20.8889 6.64039 19.9949 4.85726 18.207L2.83687 16.1811C1.72104 15.0622 1.72104 13.2482 2.83687 12.1294M19 12.1294L10.9184 4.02587M19 12.1294H2.83687M10.9184 4.02587L2.83687 12.1294M10.9184 4.02587L8.89805 2',
    'M22 20C22 21.1046 21.1046 22 20 22C18.8954 22 18 21.1046 18 20C18 18.8954 20 17 20 17C20 17 22 18.8954 22 20Z',
  ),
  shadow: stroked(
    'M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z',
    'M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12',
    'M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17',
  ),
  tracking: stroked('m15 16 2.536-7.328a1.02 1.02 1 0 1 1.928 0L22 16', 'M15.697 14h5.606', 'm2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16', 'M3.304 13h6.392'),
  motion: stroked('M12.8 19.6A2 2 0 1 0 14 16H2', 'M17.5 8a2.5 2.5 0 1 1 2 4H2', 'M9.8 4.4A2 2 0 1 1 11 8H2'),
};
