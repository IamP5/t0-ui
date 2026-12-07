// A reader case names pairs its broken copy must and must not measure. They are judged against
// the pairs of the case's own tree, so a model a later port adds cannot flip the case.
import { describe, expect, it } from 'vitest';

import { READER_MUTATIONS, caseOwner, pairsNamed, type NamedPair } from './model';

const WHERE = 'button/button.ts ButtonStyle <button> [variant=default]';
const KEEPS_FILL = `${WHERE} | text-primary-foreground | bg-primary over`;
const ON_CHILD_FILL = `${WHERE} | text-primary-foreground | *:[button]:bg-background over`;
const CASE = { file: 'alert/alert.ts', measures: [ON_CHILD_FILL], never: [KEEPS_FILL] };

const pair = (owner: string, on: string): NamedPair => ({
  owner,
  where: WHERE,
  text: 'text-primary-foreground',
  on,
  mode: 'light',
});
const onChildFill = pair('alert', '*:[button]:bg-background over bg-card over page');

describe('pairsNamed', () => {
  it('takes the fragment named after the folder of the file as the case tree', () => {
    expect(caseOwner(CASE)).toBe('alert');
  });

  it('reports a never pair inside the case tree, so the case is not caught', () => {
    const wrong = pairsNamed(CASE, [
      onChildFill,
      pair('alert', 'bg-primary over bg-card over page'),
    ]);
    expect(wrong).toBe(`it measures "${KEEPS_FILL}", which the browser never draws`);
  });

  it('passes when the same pair is measured only in another fragment', () => {
    // The Button in the header of a code block is no child the class reaches, and keeps its fill.
    expect(
      pairsNamed(CASE, [onChildFill, pair('code-block', 'bg-primary over page')]),
    ).toBeUndefined();
  });

  it('reports a measures pair that only another fragment has', () => {
    const elsewhere = pair('code-block', '*:[button]:bg-background over page');
    expect(pairsNamed(CASE, [elsewhere])).toBe(`it does not measure "${ON_CHILD_FILL}"`);
  });

  it('every case that names pairs brings the roots those pairs are judged in', () => {
    const naming = READER_MUTATIONS.filter(
      (m) => m.measures !== undefined || m.never !== undefined,
    );
    expect(naming.length).toBeGreaterThan(0);
    expect(naming.filter((m) => m.roots === undefined).map((m) => m.name)).toEqual([]);
  });
});
