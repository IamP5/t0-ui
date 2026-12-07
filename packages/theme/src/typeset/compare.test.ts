import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { KEPT, SHADCN_TYPESET_PATH, compareTypeset, parse } from './compare';
import { TYPESET_PRESETS, typesetToCss } from './typeset';

const upstream = readFileSync(SHADCN_TYPESET_PATH, 'utf8');
const ours = typesetToCss(TYPESET_PRESETS);

describe('typeset.css against shadcn typeset.css', () => {
  const diff = compareTypeset(ours, upstream);

  it('differs only where a KEPT entry says why', () => {
    expect(diff.unexplained).toEqual([]);
  });

  it.each(KEPT.map((k) => [k.name]))('KEPT entry "%s" still matches a difference', (name) => {
    expect(diff.kept.get(name)?.length).toBeGreaterThan(0);
  });

  it('keeps upstream rule order', () => {
    expect(diff.order.ours).toEqual(diff.order.upstream);
    const upstreamPaths = new Set(parse(upstream).map((b) => b.path.join(' | ')));
    expect(diff.order.upstream).toEqual([...upstreamPaths]);
  });

  it('fails when one declaration drifts', () => {
    const drifted = ours.replace('line-height: 1.4;', 'line-height: 1.5;');
    expect(drifted).not.toBe(ours);
    expect(compareTypeset(drifted, upstream).unexplained.map((u) => u.side).sort()).toEqual([
      'ours',
      'upstream',
    ]);
  });

  it('fails when a rule is dropped', () => {
    const dropped = ours.replace(/\n {4}&:where\(ol > li\)::marker \{\n.*\n {4}\}/, '');
    expect(dropped).not.toBe(ours);
    expect(compareTypeset(dropped, upstream).unexplained).toEqual([
      expect.objectContaining({ side: 'upstream', declaration: expect.stringContaining('&:where(ol > li)::marker { color: var(--typeset-muted) }') }),
    ]);
  });
});
