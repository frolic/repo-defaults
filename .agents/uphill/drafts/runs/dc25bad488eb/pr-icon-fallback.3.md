`TldrawUiIcon` no longer crashes when it renders outside `<Tldraw>`. If there is no provider, it now uses the default icon URLs.

Before, the icon called `useAssetUrls()`, which throws `useAssetUrls must be used within an AssetUrlsProvider` without a provider. That kept standalone components in `@tldraw/commenting` from using the shared icons. These are `CommentsList`, `SendButton` and `ReactionPicker`. The package inlined its own SVGs instead. Now those components can drop the inline copies without needing a provider. This PR doesn't move them.

The icon now calls a new internal hook, `useAssetUrlsOrDefaults()`. It returns the context value if there is one and `defaultUiAssetUrls` if not. Inside a provider nothing changes, because `<Tldraw>` starts from the same defaults. `useAssetUrls()` still throws, so other callers behave as before.

Rendering `<TldrawUiIcon icon="check" label="Check" />` with no provider now shows the default check icon.

The new `TldrawUiIcon.test.tsx` covers two cases. With no provider, the icon uses the default URLs. Inside an `AssetUrlsProvider`, it uses the URLs the provider supplies.
