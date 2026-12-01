`TldrawUiIcon` no longer crashes when you render it outside `<Tldraw>` or `TldrawUiContextProvider`. It now shows the default icon.

Before this change, the icon read its asset URLs with `useAssetUrls()`. That hook throws "useAssetUrls must be used within an AssetUrlsProvider" when no provider exists. Because of the crash, standalone components in @tldraw/commenting, such as `CommentsList`, `SendButton`, and `ReactionPicker`, could not use the shared icon set. The package inlined its own SVG icons instead.

The icon now calls a new internal hook, `useAssetUrlsOrDefaults()`. If there is no provider, the hook returns `defaultUiAssetUrls`, which are the defaults that `<Tldraw>` starts from. Inside a provider it returns the provided URLs, so behaviour there is unchanged. Rendering `<TldrawUiIcon icon="check" label="Check" />` with no provider now gives the default check icon.

This lets @tldraw/commenting move off its inline icons without requiring a provider for its standalone components. That move is not part of this PR.

The new tests render the icon with no provider and inside an `AssetUrlsProvider`. They check that the first uses the default URL and the second uses the URL it was given.
