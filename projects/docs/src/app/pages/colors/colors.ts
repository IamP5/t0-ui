import { Injectable, computed, signal } from '@angular/core';
import { createLocalStorage } from '@ui-sdk/core';
import type { Palette, Swatch } from './colors-data';

// Upstream's getColorFormat order, which its format selector lists.
export const COLOR_FORMATS = ['className', 'hex', 'rgb', 'hsl', 'oklch', 'var'] as const;
export type ColorFormat = (typeof COLOR_FORMATS)[number];

/** The text a swatch copies in each format. */
export function colorValue(palette: Palette, swatch: Swatch, format: ColorFormat): string {
  switch (format) {
    case 'className':
      return `${palette.name}-${swatch.scale}`;
    case 'var':
      return `--color-${palette.name}-${swatch.scale}`;
    default:
      return swatch[format];
  }
}

/** What the format selector shows beside each format. Upstream shows `bg-<name>-100` for className whatever the swatch. */
export function formatPreview(palette: Palette, format: ColorFormat): string {
  return format === 'className' ? `bg-${palette.name}-100` : colorValue(palette, palette.swatches[0], format);
}

interface Saved {
  readonly format: ColorFormat;
  readonly lastCopied: string;
}

function parse(text: string | null): Saved {
  const fallback: Saved = { format: 'hsl', lastCopied: '' };
  try {
    const value: unknown = JSON.parse(text ?? '');
    if (typeof value !== 'object' || value === null) return fallback;
    const { format, lastCopied } = value as Record<string, unknown>;
    return {
      format: COLOR_FORMATS.includes(format as ColorFormat) ? (format as ColorFormat) : fallback.format,
      lastCopied: typeof lastCopied === 'string' ? lastCopied : '',
    };
  } catch {
    return fallback;
  }
}

/** Upstream's `colors` atom: the format every palette copies in, and the value copied last, kept in localStorage under the same key. */
@Injectable()
export class ColorsState {
  readonly #storage = createLocalStorage('colors');
  readonly #saved = signal(parse(this.#storage.get()));

  readonly format = computed(() => this.#saved().format);
  readonly lastCopied = computed(() => this.#saved().lastCopied);

  setFormat(format: ColorFormat): void {
    this.#save({ ...this.#saved(), format });
  }

  setLastCopied(lastCopied: string): void {
    this.#save({ ...this.#saved(), lastCopied });
  }

  #save(next: Saved): void {
    this.#saved.set(next);
    this.#storage.set(JSON.stringify(next));
  }
}
