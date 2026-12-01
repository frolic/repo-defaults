The shared icon component no longer crashes when it renders outside the tldraw editor.

`TldrawUiIcon` read its icon URLs with `useAssetUrls()`, which throws an error when no provider exists. Standalone components in @tldraw/commenting also render without a provider. Because of that, `CommentsList`, `SendButton`, and `ReactionPicker` couldn't use the shared icons, and the package inlined its own SVGs.

`TldrawUiIcon` now calls a new internal hook, `useAssetUrlsOrDefaults()`. The hook returns the provider's URLs if there is a provider, and `defaultUiAssetUrls` if there isn't. Those are the same defaults `<Tldraw>` starts from, so nothing changes inside a provider. Without one, rendering the `check` icon shows the default icon instead of throwing.

This unblocks moving @tldraw/commenting off its inline icons without requiring a provider for its standalone components. That move is not part of this PR. The new tests render the icon with and without an `AssetUrlsProvider` and check which URL it uses.
