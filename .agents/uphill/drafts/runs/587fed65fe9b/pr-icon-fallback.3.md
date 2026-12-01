`TldrawUiIcon` used to crash when you rendered it outside `<Tldraw>`. Now it shows the default icon.

The icon looked up its URLs with `useAssetUrls()`. That hook throws if no provider exists, with "useAssetUrls must be used within an AssetUrlsProvider". The standalone components in `@tldraw/commenting` have no provider. Because of that crash they couldn't use the shared icons, and the package inlined its own SVGs. This affects `CommentsList`, `SendButton` and `ReactionPicker`.

This adds an internal hook, `useAssetUrlsOrDefaults()`. When no provider exists, it returns `defaultUiAssetUrls`. These are the same defaults that `<Tldraw>` starts from. `TldrawUiIcon` now calls the new hook. Inside a provider it behaves as before.

The commenting package can now move off its inline icons. Its standalone components still don't need a provider.

The new tests render the check icon twice. Without a provider it must use the default URL. Inside an `AssetUrlsProvider` it must use the custom URL.
