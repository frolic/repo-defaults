Icons from the shared set now render outside the editor instead of crashing.

Before, `TldrawUiIcon` read its asset URLs through `useAssetUrls()`, which throws when no provider exists. Rendering the icon outside `<Tldraw>` or `TldrawUiContextProvider` failed with "useAssetUrls must be used within an AssetUrlsProvider". Because of this, standalone components in @tldraw/commenting, such as `CommentsList`, `SendButton`, and `ReactionPicker`, could not use the shared icons. The package inlined its own SVG icons instead.

Now `TldrawUiIcon` falls back to `defaultUiAssetUrls` when there is no provider. These are the same defaults that `<Tldraw>` starts from, and inside a provider nothing changes. Rendering `<TldrawUiIcon icon="check" label="Check" />` with no provider shows the default icon.

The fallback comes from a new internal hook, `useAssetUrlsOrDefaults`, which returns the context value or the defaults. Two tests cover rendering with and without a provider. The fix lets @tldraw/commenting move off its inline icons without requiring a provider for its standalone components.
