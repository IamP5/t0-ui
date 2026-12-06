import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compileMotion } from '../src/motion';
import { motionCssPath, writeMotionCss } from './generate-motion';

describe('generate-motion', () => {
  it('committed motion.css matches compileMotion(). Run `pnpm exec tsx packages/theme/scripts/generate-motion.ts`', () => {
    expect(readFileSync(motionCssPath, 'utf8')).toBe(compileMotion());
  });

  it('writes the file and leaves no temp file behind', () => {
    const dir = mkdtempSync(join(tmpdir(), 't0-motion-gen-'));
    try {
      writeMotionCss(join(dir, 'motion.css'));
      expect(readFileSync(join(dir, 'motion.css'), 'utf8')).toBe(compileMotion());
      expect(readdirSync(dir)).toEqual(['motion.css']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
