export interface Logo {
  readonly name: string;
  /** The outline of the mark, in a box of 24 by 24. */
  readonly path: string;
}

// Placeholders, each named after what it draws. They are no real companies. Put the logos of your
// customers here, in one color, so they follow the theme.
export const LOGOS: readonly Logo[] = [
  { name: 'Half Moon', path: 'M12 2a10 10 0 1 0 10 10A8 8 0 0 1 12 2z' },
  { name: 'Two Peaks', path: 'M1 20 8.5 5l4 7.5L15.5 8 23 20z' },
  { name: 'Four Petals', path: 'M11 11H6a4.5 4.5 0 1 1 5-5zM13 11V6a4.5 4.5 0 1 1 5 5zM13 13h5a4.5 4.5 0 1 1-5 5zM11 13v5a4.5 4.5 0 1 1-5-5z' },
  { name: 'Stair Step', path: 'M3 21v-6h6V9h6V3h6v18z' },
  { name: 'Two Circles', path: 'M9 5a7 7 0 1 0 0 14A7 7 0 0 0 9 5zM15 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z' },
  { name: 'Five Squares', path: 'M3 3h6v6H3zM15 3h6v6h-6zM9 9h6v6H9zM3 15h6v6H3zM15 15h6v6h-6z' },
  { name: 'Open Ring', path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z' },
  { name: 'Three Bars', path: 'M3 11h4v10H3zM10 3h4v18h-4zM17 7h4v14h-4z' },
];
