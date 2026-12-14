Use it for text of unknown length that should take only a few lines at first, such as a description or a review. To hide content completely until it is opened, use Collapsible. For one line cut with an ellipsis, use the `truncate` utility.

Write the text in `t0ExpandableTextContent`, on a `p`, or on a `div` when it holds paragraphs. Do not add `line-clamp-*`. Set `lines` on `t0ExpandableText` for the number of lines that show.

Write `<button t0ExpandableTextTrigger></button>` empty. It draws its own labels, "Show more" and "Show less". Set `more` and `less` to translate them, or to tell several buttons on a page apart. An icon goes inside the button. Turn a chevron with `motion-morph group-aria-expanded/button:rotate-180`.

The trigger is hidden when the text fits, so do not check the length of the text yourself.

Put classes for the text on `t0ExpandableText`, or on the content. Layout classes such as `flex` and `gap-*` go on an element inside the content, because the content wraps what is in it.

The whole text stays in the page, so people and agents can read and find it while it is closed.
