Icons now render outside the tldraw UI providers instead of crashing.

Before this change, `TldrawUiIcon` threw `useAssetUrls must be used within an AssetUrlsProvider` if nothing above it supplied asset URLs. Standalone components in @tldraw/commenting, such as `CommentsList` and `SendButton`, could not use the shared icon set because of this. The package inlined its own SVG icons instead.

Now `TldrawUiIcon` falls back to `defaultUiAssetUrls` when there is no provider. `<Tldraw>` starts from the same defaults. Inside a provider nothing changes.

The fallback comes from a new internal hook, `useAssetUrlsOrDefaults`, in `asset-urls.tsx`. `useAssetUrls` still throws without a provider. Two new tests render the check icon with no provider and inside an `AssetUrlsProvider` with a custom URL.

This lets @tldraw/commenting move off its inline icons later without requiring a provider for its standalone components.
