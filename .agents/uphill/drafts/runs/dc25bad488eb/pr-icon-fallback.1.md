`TldrawUiIcon` no longer crashes when you render it outside `<Tldraw>` or `TldrawUiContextProvider`. Without a provider, it now uses `defaultUiAssetUrls`, the same defaults that `<Tldraw>` starts from.

Before this change, the icon read its URLs through `useAssetUrls()`, which throws `useAssetUrls must be used within an AssetUrlsProvider` if no provider exists. That kept the standalone components in `@tldraw/commenting` from using the shared icons. `CommentsList`, `SendButton` and `ReactionPicker` all hit it, so the package inlined its own SVGs. This change lets us move it back to the shared icons without requiring a provider.

The fix adds an internal hook, `useAssetUrlsOrDefaults()`, which returns the context value or falls back to `defaultUiAssetUrls`. `TldrawUiIcon` calls it in place of `useAssetUrls()`. Inside a provider the behaviour is the same as before. If you render `<TldrawUiIcon icon="check" label="Check" />` with no provider, you now get the default check icon.

The new `TldrawUiIcon.test.tsx` covers both cases: the default URLs with no provider, and custom URLs from an `AssetUrlsProvider`.
