`TldrawUiIcon` no longer crashes when you render it outside `<Tldraw>`. It now falls back to the default icons if there is no provider.

Before this change, rendering `<TldrawUiIcon icon="check" label="Check" />` without a provider threw `useAssetUrls must be used within an AssetUrlsProvider`. The icon read its URLs through `useAssetUrls()`, which throws when no provider exists. Because of this, standalone components in @tldraw/commenting could not use the shared icon set. These include `CommentsList`, `SendButton`, and `ReactionPicker`. The package inlined its own SVG icons instead.

Now `TldrawUiIcon` calls a new internal hook, `useAssetUrlsOrDefaults()`. The hook returns `defaultUiAssetUrls` when there is no provider. These are the same defaults that `<Tldraw>` starts from. Inside a provider, nothing changes.

This unblocks moving @tldraw/commenting off its inline icons without requiring a provider for its standalone components.

I added `TldrawUiIcon.test.tsx` with two tests. One renders the icon with no provider and checks for the default URL. The other renders it inside an `AssetUrlsProvider` and checks for the custom URL.
