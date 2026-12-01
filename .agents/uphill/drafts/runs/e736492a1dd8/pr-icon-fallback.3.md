`TldrawUiIcon` crashed with "useAssetUrls must be used within an AssetUrlsProvider" when rendered outside `<Tldraw>` or `TldrawUiContextProvider`. It now falls back to `defaultUiAssetUrls` when there is no provider. These are the same defaults that `<Tldraw>` starts from.

The crash came from `useAssetUrls()`, which throws if no provider exists. Because of it, the standalone components in `@tldraw/commenting` could not use the shared icon set. These include `CommentsList`, `SendButton` and `ReactionPicker`. The package inlined its own SVG icons instead.

This adds an internal hook, `useAssetUrlsOrDefaults()`. It returns the provided URLs if there is a provider, and the defaults if not. `TldrawUiIcon` uses it in place of `useAssetUrls()`. Inside a provider, behaviour is unchanged.

With no provider, `<TldrawUiIcon icon="check" label="Check" />` now shows the default check icon instead of throwing.

This unblocks moving `@tldraw/commenting` off its inline icons, because its standalone components no longer need a provider. That move is not part of this PR.

Two new tests cover the default URLs with no provider and custom URLs inside a provider.
