Use it where a page has a search that few people need, and little room: a toolbar, a header or a list. Where search is the main thing on the page, use an input group that is always open.

Write `<button t0ExpandingSearchTrigger><svg lucideSearch /></button>` and then `<input t0ExpandingSearchInput type="search" />` inside `t0ExpandingSearch`. The button needs its icon from you.

Set `aria-label` on `t0ExpandingSearch`, and not on the button or the input. Both take it. Make it say what is searched, such as `Search projects`. An agent opens the search by that name with `press`, fills it with `setValue`, and closes it with `close`.

Bind `[(value)]` on the input and `[(open)]` on `t0ExpandingSearch`. Closing empties the input, so the bound text becomes an empty string. Do not keep a filter from an earlier search. Set `defaultOpen` when the input starts with text.

It has no list of results. Filter what the page already shows, or put it on a `form` and go to a page of results. For suggestions under the input, use Combobox or Command.

Put other content, such as a clear button, after the input in a `t0InputGroupAddon align="inline-end"`. A clear button has to return focus to the input, as in `(action)="query.set(''); field.focus()"`.

It grows to the width of the input, `w-56`, and never past its container. Set the width on the input, and not on `t0ExpandingSearch`. Give `t0ExpandingSearch` the class `ms-auto` to rest it at the end of a row. Let a heading beside it have `truncate`, so there is room on a phone.

To open it with a key, call `expand()` of `viewChild(ExpandingSearch)` in the handler of `useShortcut`.
