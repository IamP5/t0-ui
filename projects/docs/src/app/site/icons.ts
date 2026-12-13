import { Component, input } from '@angular/core';

export interface SiteIconData {
  readonly viewBox: string;
  /** Tabler outlines stroke their paths. Brand and file-type marks fill them. */
  readonly stroke?: boolean;
  readonly paths: readonly string[];
}

// Marks lucide does not draw: brand logos, file types and the Tabler outlines upstream's site uses.
// Pass the data, not a name, so a page ships only the marks it draws.
@Component({
  selector: 'svg[siteIcon]',
  host: {
    '[attr.viewBox]': 'icon().viewBox',
    '[attr.fill]': "icon().stroke ? 'none' : 'currentColor'",
    '[attr.stroke]': "icon().stroke ? 'currentColor' : null",
    '[attr.stroke-width]': "icon().stroke ? '2' : null",
    '[attr.stroke-linecap]': "icon().stroke ? 'round' : null",
    '[attr.stroke-linejoin]': "icon().stroke ? 'round' : null",
    'aria-hidden': 'true',
  },
  template: `
    @for (d of icon().paths; track d) {
      <svg:path [attr.d]="d" />
    }
  `,
})
export class SiteIcon {
  readonly icon = input.required<SiteIconData>({ alias: 'siteIcon' });
}

export const gitHubIcon: SiteIconData = {
  viewBox: '0 0 438.549 438.549',
  paths: [
    'M409.132 114.573c-19.608-33.596-46.205-60.194-79.798-79.8-33.598-19.607-70.277-29.408-110.063-29.408-39.781 0-76.472 9.804-110.063 29.408-33.596 19.605-60.192 46.204-79.8 79.8C9.803 148.168 0 184.854 0 224.63c0 47.78 13.94 90.745 41.827 128.906 27.884 38.164 63.906 64.572 108.063 79.227 5.14.954 8.945.283 11.419-1.996 2.475-2.282 3.711-5.14 3.711-8.562 0-.571-.049-5.708-.144-15.417a2549.81 2549.81 0 01-.144-25.406l-6.567 1.136c-4.187.767-9.469 1.092-15.846 1-6.374-.089-12.991-.757-19.842-1.999-6.854-1.231-13.229-4.086-19.13-8.559-5.898-4.473-10.085-10.328-12.56-17.556l-2.855-6.57c-1.903-4.374-4.899-9.233-8.992-14.559-4.093-5.331-8.232-8.945-12.419-10.848l-1.999-1.431c-1.332-.951-2.568-2.098-3.711-3.429-1.142-1.331-1.997-2.663-2.568-3.997-.572-1.335-.098-2.43 1.427-3.289 1.525-.859 4.281-1.276 8.28-1.276l5.708.853c3.807.763 8.516 3.042 14.133 6.851 5.614 3.806 10.229 8.754 13.846 14.842 4.38 7.806 9.657 13.754 15.846 17.847 6.184 4.093 12.419 6.136 18.699 6.136 6.28 0 11.704-.476 16.274-1.423 4.565-.952 8.848-2.383 12.847-4.285 1.713-12.758 6.377-22.559 13.988-29.41-10.848-1.14-20.601-2.857-29.264-5.14-8.658-2.286-17.605-5.996-26.835-11.14-9.235-5.137-16.896-11.516-22.985-19.126-6.09-7.614-11.088-17.61-14.987-29.979-3.901-12.374-5.852-26.648-5.852-42.826 0-23.035 7.52-42.637 22.557-58.817-7.044-17.318-6.379-36.732 1.997-58.24 5.52-1.715 13.706-.428 24.554 3.853 10.85 4.283 18.794 7.952 23.84 10.994 5.046 3.041 9.089 5.618 12.135 7.708 17.705-4.947 35.976-7.421 54.818-7.421s37.117 2.474 54.823 7.421l10.849-6.849c7.419-4.57 16.18-8.758 26.262-12.565 10.088-3.805 17.802-4.853 23.134-3.138 8.562 21.509 9.325 40.922 2.279 58.24 15.036 16.18 22.559 35.787 22.559 58.817 0 16.178-1.958 30.497-5.853 42.966-3.9 12.471-8.941 22.457-15.125 29.979-6.191 7.521-13.901 13.85-23.131 18.986-9.232 5.14-18.182 8.85-26.84 11.136-8.662 2.286-18.415 4.004-29.263 5.146 9.894 8.562 14.842 22.077 14.842 40.539v60.237c0 3.422 1.19 6.279 3.572 8.562 2.379 2.279 6.136 2.95 11.276 1.995 44.163-14.653 80.185-41.062 108.068-79.226 27.88-38.161 41.825-81.126 41.825-128.906-.01-39.771-9.818-76.454-29.414-110.049z',
  ],
};

export const v0Icon: SiteIconData = {
  viewBox: '0 0 40 20',
  paths: [
    'M23.3919 0H32.9188C36.7819 0 39.9136 3.13165 39.9136 6.99475V16.0805H36.0006V6.99475C36.0006 6.90167 35.9969 6.80925 35.9898 6.71766L26.4628 16.079C26.4949 16.08 26.5272 16.0805 26.5595 16.0805H36.0006V19.7762H26.5595C22.6964 19.7762 19.4788 16.6139 19.4788 12.7508V3.68923H23.3919V12.7508C23.3919 12.9253 23.4054 13.0977 23.4316 13.2668L33.1682 3.6995C33.0861 3.6927 33.003 3.68923 32.9188 3.68923H23.3919V0Z',
    'M13.7688 19.0956L0 3.68759H5.53933L13.6231 12.7337V3.68759H17.7535V17.5746C17.7535 19.6705 15.1654 20.6584 13.7688 19.0956Z',
  ],
};

export const tablerArrowLeft: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M5 12l14 0', 'M5 12l6 6', 'M5 12l6 -6'] };
export const tablerArrowRight: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M5 12l14 0', 'M13 18l6 -6', 'M13 6l6 6'] };
export const tablerArrowUpRight: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M17 7l-10 10', 'M8 7l9 0l0 9'] };
export const tablerCheck: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M5 12l5 5l10 -10'] };
export const tablerChevronDown: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M6 9l6 6l6 -6'] };
export const tablerChevronLeft: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M15 6l-6 6l6 6'] };
export const tablerChevronRight: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M9 6l6 6l-6 6'] };
export const tablerCopy: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M7 7m0 2.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z', 'M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1'] };
export const tablerPlus: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M12 5l0 14', 'M5 12l14 0'] };
export const tablerTerminal: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M5 7l5 5l-5 5', 'M12 19l7 0'] };
export const tablerAlertCircle: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0', 'M12 8v4', 'M12 16h.01'] };
export const tablerContrast: SiteIconData = { viewBox: '0 0 24 24', stroke: true, paths: ['M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 3l0 18', 'M12 9l4.65 -4.65', 'M12 14.3l7.37 -7.37', 'M12 19.6l8.85 -8.85'] };
