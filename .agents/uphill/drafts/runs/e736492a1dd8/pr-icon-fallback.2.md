Icons from the shared set now work outside the editor instead of crashing.

Before, `TldrawUiIcon` threw "useAssetUrls must be used within an AssetUrlsProvider" if you rendered it outside `<Tldraw>` or `TldrawUiContextProvider`. The hook it used to read asset URLs needs a provider. Because of that, standalone components in @tldraw/commenting couldn't use the shared icons. `CommentsList`, `SendButton`, and `ReactionPicker` are three of them, and the package drew its own inline SVGs instead.

Now the icon uses `defaultUiAssetUrls` when no provider exists. `<Tldraw>` starts from the same defaults, and inside a provider nothing changes. Rendering `<TldrawUiIcon icon="check" label="Check" />` with no provider shows the default check icon.

I added an internal hook, `useAssetUrlsOrDefaults`, for the fallback. `useAssetUrls` still throws without a provider. The new tests cover rendering with and without one.

With this in place, @tldraw/commenting can drop its inline icons without asking users to wrap its standalone components in a provider. This PR doesn't make that move.
