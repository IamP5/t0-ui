An accordion value is always an array of strings, also when one item can open. Add `multiple` to let several items stay open.

The panel puts your `class` on the element inside it, as shadcn/ui does. Bind it as `[class]` when the class sets padding or a margin, because Angular also leaves a static `class` attribute on the panel itself, and padding there stops the panel collapsing to nothing.
