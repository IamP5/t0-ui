import { cn } from './utils';

describe('cn', () => {
  it('lets a later Tailwind class win over an earlier conflicting one', () => {
    expect(cn('px-4 py-2', 'px-2')).toBe('py-2 px-2');
  });
});
