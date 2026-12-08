import { describe, expect, it } from 'vitest';
import { preserveEnd } from './chart-demo';

// The widths of the 30 labels, Apr 1 to Apr 30, in 12 px of the site's font, as ui.shadcn.com draws them.
// Labels it did not show at any width are given the width of a label like them.
const MEASURED: Record<number, number> = {
  1: 26.95, 2: 29.78, 5: 29.86, 6: 29.47, 8: 29.59, 9: 29.47, 10: 34.8, 11: 31.09, 13: 34.31, 14: 34.09, 15: 34.47,
  17: 33, 18: 33.97, 20: 37.73, 21: 34.27, 22: 37.2, 23: 36.89, 25: 37.3, 26: 36.89, 30: 37.66,
};
const widths = Array.from({ length: 30 }, (_, index) => MEASURED[index + 1] ?? (index + 1 < 10 ? 29.6 : 35));
const days = (width: number) => [...preserveEnd(width, widths, 32)].sort((a, b) => a - b).map((index) => index + 1);

describe('the x-axis labels of the chart demo', () => {
  it('shows the days upstream shows on a desktop page, every fourth back from Apr 30', () => {
    expect(days(590)).toEqual([2, 6, 10, 14, 18, 22, 26, 30]);
  });

  it('shows the days upstream shows on a phone, where the gaps follow the widths of the labels', () => {
    expect(days(324)).toEqual([1, 8, 15, 22, 30]);
  });

  it('shows the days upstream shows at the widths between', () => {
    expect(days(364)).toEqual([5, 11, 17, 23, 30]);
    expect(days(454)).toEqual([5, 10, 15, 20, 25, 30]);
    expect(days(542)).toEqual([1, 5, 9, 13, 17, 21, 25, 30]);
  });
});
