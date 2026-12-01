The icon component no longer crashes when you render it outside a tldraw provider.

`TldrawUiIcon` used to throw `useAssetUrls must be used within an AssetUrlsProvider` when no provider was above it. The standalone components in `@tldraw/commenting` render without one, like `CommentsList`, `SendButton` and `ReactionPicker`. They couldn't use the shared icon set. The package inlined its own SVG icons instead.

If there is no provider, `TldrawUiIcon` now uses `defaultUiAssetUrls`. These are the defaults `<Tldraw>` starts from. Inside a provider nothing changes. Rendering `<TldrawUiIcon icon="check" label="Check" />` with no provider shows the default icon.

The fallback is a new internal hook, `useAssetUrlsOrDefaults()`. It unblocks moving `@tldraw/commenting` off its inline icons without requiring a provider for its standalone components.

I added two tests. One renders the icon with no provider and expects the default URL. The other renders it inside an `AssetUrlsProvider` and expects the provided URL.
