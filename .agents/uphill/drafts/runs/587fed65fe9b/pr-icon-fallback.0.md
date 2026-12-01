Icons from the shared set now work outside the main editor component. Before, `TldrawUiIcon` threw `useAssetUrls must be used within an AssetUrlsProvider` if you rendered it without a provider.

Because of that crash, standalone components in `@tldraw/commenting` could not use the shared icons. The package inlined its own SVGs instead. The comments list and the reaction picker are examples.

Now `TldrawUiIcon` falls back to the default asset URLs if there is no provider. A new internal hook, `useAssetUrlsOrDefaults`, does the lookup. These are the defaults `<Tldraw>` starts from. Inside a provider, nothing changes.

This lets the commenting package drop its inline icons without requiring a provider. The new tests cover an icon with no provider and an icon with custom URLs.
