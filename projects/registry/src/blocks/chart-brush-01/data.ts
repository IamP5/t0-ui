import type { Day } from './components/days';

const DAY_MS = 86_400_000;

// A year of made-up traffic: weekends are quiet, and a launch in November stands out. Put the rows of your app here,
// the oldest first and no day left out.
function madeUpYear(): Day[] {
  const start = Date.UTC(2025, 0, 1);
  let seed = 7;
  return Array.from({ length: 365 }, (_, index) => {
    const date = new Date(start + index * DAY_MS);
    seed = (seed * 16_807) % 2_147_483_647;
    const chance = 0.88 + (seed / 2_147_483_647) * 0.24;
    const weekend = date.getUTCDay() % 6 === 0 ? 0.74 : 1;
    const launch = index < 306 ? 0 : 3_400 * 0.93 ** (index - 306);
    const season = 800 * Math.sin(index / 24);
    return { date: date.toISOString().slice(0, 10), visitors: Math.round((2_600 + index * 5 + season + launch) * weekend * chance) };
  });
}

export const days: readonly Day[] = madeUpYear();
