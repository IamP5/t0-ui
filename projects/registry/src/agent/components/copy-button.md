Use it for a press that puts one text on the clipboard: a link, a key, a command, an ID. For the code in a Code Block use `t0CodeBlockCopyButton`, and for text a person selects use no button.

Put `t0CopyButton` on a `<button>` with `[value]`, which is read when it is pressed. Write the label as content, such as "Copy link". With an icon size it draws the icons alone and leaves the content out, so write `aria-label` there. Do not add an icon, a state or a timer of your own: it shows the check and "Copied" for two seconds, announces it, and has `data-copied` meanwhile. Set `copiedLabel` in the language of the page.

Where a page has more than one, give each a name with a word the others lack, such as "Copy the project ID".

The browser can refuse the clipboard: on a page that is not served over https, or in an iframe without `allow="clipboard-write"`. The button then stays as it is and `(copyError)` emits the error. Answer it with another way to get the text, such as selecting it in its field. `(copySuccess)` emits the text that was copied. `(action)` comes with every press, before either of them.

The width follows the label on show. Use `stable` where something is beside it, such as in a toolbar or a table. Variants and sizes are those of Button.
