/** Whether a class list names a `theme-<name>` class. Their rules are in theme-classes.css, which a preview frame loads only when this holds. */
export const namesTheme = (classes: string): boolean => /(^|\s)theme-/.test(classes);
