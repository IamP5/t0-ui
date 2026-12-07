import { InjectionToken, signal, type Signal } from '@angular/core';

/** What the preview cards read from the page that hosts them. */
export interface PreviewContext {
  /** Display name of the current style, the heading of the style overview card. */
  readonly styleTitle: string;
  /** Display name of the body font. */
  readonly font: string;
  /** Display name of the heading font, or `null` when headings inherit the body font. */
  readonly fontHeading: string | null;
  /** Whether chart bars take rounded corners. False for a square style. */
  readonly rounded: boolean;
}

export const DEFAULT_PREVIEW_CONTEXT: PreviewContext = {
  styleTitle: 'Default',
  font: 'Geist',
  fontHeading: null,
  rounded: true,
};

/** A card injects this and reads the signal. With no provider it holds `DEFAULT_PREVIEW_CONTEXT`. */
export const PREVIEW_CONTEXT = new InjectionToken<Signal<PreviewContext>>('PREVIEW_CONTEXT', {
  providedIn: 'root',
  factory: () => signal(DEFAULT_PREVIEW_CONTEXT).asReadonly(),
});
