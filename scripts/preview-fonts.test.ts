// The create page's preview draws every font of its Font and Heading pickers. Each needs a face
// the page declares: create/preview-fonts.css holds the latin subset of each, and the site's own
// stylesheet the two Geist fonts.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import { FONT_DEFINITIONS, FONTS } from '../packages/theme/src/theme/preset';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHEET = 'projects/docs/src/app/create/preview-fonts.css';
const SITE_FONTS = ['geist', 'geist-mono'] as const;

interface Face {
  readonly family: string;
  readonly src: string;
  readonly range: string;
}

function faces(path: string): Face[] {
  const out: Face[] = [];
  postcss.parse(readFileSync(join(ROOT, path), 'utf8')).walkAtRules('font-face', (rule) => {
    const value = (prop: string) => {
      let found = '';
      rule.walkDecls(prop, (d) => void (found = d.value));
      return found;
    };
    out.push({ family: value('font-family').replace(/^'|'$/g, ''), src: value('src'), range: value('unicode-range') });
  });
  return out;
}

const familyOf = (font: (typeof FONTS)[number]) => /^'([^']+)'/.exec(FONT_DEFINITIONS[font].stack)![1]!;

describe('the fonts of the create preview', () => {
  const declared = faces(SHEET);

  it('declares one face for each font but the site fonts, from the package its registry item installs, in the latin subset', () => {
    const wanted = FONTS.filter((font) => !(SITE_FONTS as readonly string[]).includes(font));
    expect(declared.map((face) => face.family).sort()).toEqual(wanted.map(familyOf).sort());
    for (const font of wanted) {
      const face = declared.find((f) => f.family === familyOf(font))!;
      const url = /url\('([^']+)'\)/.exec(face.src)![1]!;
      expect(url, font).toContain(`/node_modules/${FONT_DEFINITIONS[font].package}/files/`);
      expect(url, font).toMatch(/-latin-(wght|400)-normal\.woff2$/);
      expect(existsSync(resolve(ROOT, dirname(SHEET), url)), url).toBe(true);
      expect(face.range, font).toMatch(/^U\+0000-00FF,/);
    }
  });

  it('has the site fonts from the stylesheet every page loads', () => {
    const shared = readFileSync(join(ROOT, 'projects/docs/src/shared.css'), 'utf8');
    for (const font of SITE_FONTS) expect(shared).toContain(`@import '${FONT_DEFINITIONS[font].package}/wght.css';`);
  });
});
