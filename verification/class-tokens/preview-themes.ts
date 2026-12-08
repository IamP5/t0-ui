// The classes a preview frame of the docs app takes from the stylesheet of ThemeClasses, which the
// site's stylesheet does not hold. A frame whose previewClass names a theme loads that file, and no
// other place does, so the classes count as styled only in a previewClass.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss from 'postcss';

import { namesTheme } from '../../projects/docs/src/app/docs/preview/names-theme';

const PREVIEW = 'projects/docs/src/app/docs/preview';

/**
 * The classes that stylesheet styles on a frame. A frame has no .theme-container in it, so the file styles
 * a class of the frame only where the class alone is the selector of a rule: `.theme-blue`, and not
 * `.theme-green .theme-container`.
 */
export function themeRuled(root: string): Set<string> {
  const styleUrl = /styleUrl: '([^']+)'/.exec(readFileSync(join(root, PREVIEW, 'theme-classes.ts'), 'utf8'))?.[1];
  if (!styleUrl) throw new Error(`${PREVIEW}/theme-classes.ts names no styleUrl`);
  const classes = new Set<string>();
  postcss.parse(readFileSync(join(root, PREVIEW, styleUrl), 'utf8')).walkRules((rule) => {
    for (const selector of rule.selectors) {
      const alone = /^\.([\w-]+)$/.exec(selector.trim());
      if (alone) classes.add(alone[1]!);
    }
  });
  return classes;
}

/** Whether a frame that draws `name` loads that stylesheet for it, and the stylesheet has a rule for it. */
export const styledByTheme = (name: string, themes: ReadonlySet<string>): boolean => namesTheme(name) && themes.has(name);
