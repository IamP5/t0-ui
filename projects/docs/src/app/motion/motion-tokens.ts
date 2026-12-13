import { Component } from '@angular/core';
import {
  compileMotion,
  defaultMotionTokens,
  motionLevelVars,
  motionLevels,
  type MotionLevel,
} from '@t0/theme';

export interface TokenRow {
  readonly name: string;
  readonly value: string;
}

/** The `:root` variables motion.css declares for `tokens`, in order. Read from the generator's own output. */
export function rootTokens(css = compileMotion(defaultMotionTokens)): TokenRow[] {
  const start = css.indexOf(':root {', css.indexOf('@layer base'));
  const end = css.indexOf('\n  }', start);
  return [...css.slice(start, end).matchAll(/(--motion-[\w-]+): ([^;]+);/g)].map(
    ([, name, value]) => ({
      name,
      value,
    }),
  );
}

const GROUPS = [
  { title: 'Durations', test: (n: string) => n.startsWith('--motion-duration-') },
  { title: 'Easings', test: (n: string) => n.startsWith('--motion-ease-') },
  {
    title: 'Movement',
    test: (n: string) => /^--motion-(distance|scale|blur)-/.test(n),
  },
  { title: 'Springs for scripts', test: (n: string) => n.startsWith('--motion-spring-') },
  { title: 'Knobs and limits', test: () => true },
];

@Component({
  selector: 'docs-motion-tokens',
  host: { class: 'grid gap-6' },
  template: `
    <div class="grid gap-2">
      <h3 class="text-sm font-semibold">Levels</h3>
      <div class="overflow-x-auto rounded-lg border">
        <table class="w-full text-sm">
          <caption class="sr-only">
            Motion levels and the variables each sets
          </caption>
          <thead class="bg-muted/50 text-start text-xs text-muted-foreground">
            <tr>
              <th scope="col" class="px-3 py-2 text-start font-medium">data-motion</th>
              <th scope="col" class="px-3 py-2 text-start font-medium">Speed</th>
              <th scope="col" class="px-3 py-2 text-start font-medium">Intensity</th>
              <th scope="col" class="px-3 py-2 text-start font-medium">Spatial timing</th>
              <th scope="col" class="px-3 py-2 text-start font-medium">Morph timing</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            @for (level of levels; track level.name) {
              <tr>
                <th scope="row" class="px-3 py-2 text-start font-mono text-xs font-normal">
                  {{ level.name }}
                </th>
                <td class="px-3 py-2 font-mono text-xs tabular-nums">{{ level.speed }}</td>
                <td class="px-3 py-2 font-mono text-xs tabular-nums">{{ level.intensity }}</td>
                <td class="px-3 py-2 font-mono text-xs text-muted-foreground">
                  {{ level.spatial }}
                </td>
                <td class="px-3 py-2 font-mono text-xs text-muted-foreground">
                  {{ level.morph }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @for (group of groups; track group.title) {
      <div class="grid gap-2">
        <h3 class="text-sm font-semibold">{{ group.title }}</h3>
        <div class="overflow-x-auto rounded-lg border">
          <table class="w-full table-fixed text-sm">
            <caption class="sr-only">
              {{
                group.title
              }}
              tokens
            </caption>
            <thead class="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th scope="col" class="w-1/2 px-3 py-2 text-start font-medium">Variable</th>
                <th scope="col" class="px-3 py-2 text-start font-medium">Default</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              @for (row of group.rows; track row.name) {
                <tr>
                  <th
                    scope="row"
                    class="px-3 py-2 text-start font-mono text-xs font-normal break-all"
                  >
                    {{ row.name }}
                  </th>
                  <td
                    class="truncate px-3 py-2 font-mono text-xs text-muted-foreground"
                    [title]="row.value"
                  >
                    {{ row.value }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `,
})
export class MotionTokens {
  protected readonly levels = (Object.keys(motionLevels) as MotionLevel[]).map((name) => {
    const vars = motionLevelVars(name);
    return {
      name,
      speed: motionLevels[name].speed,
      intensity: motionLevels[name].intensity,
      spatial: `${vars['--motion-duration-spatial']}, ${vars['--motion-ease-spatial']}`,
      morph: `${vars['--motion-duration-morph']}, ${vars['--motion-ease-morph']}`,
    };
  });

  protected readonly groups = (() => {
    const rows = rootTokens();
    const taken = new Set<string>();
    return GROUPS.map(({ title, test }) => {
      const mine = rows.filter((r) => !taken.has(r.name) && test(r.name));
      mine.forEach((r) => taken.add(r.name));
      return { title, rows: mine };
    });
  })();
}
