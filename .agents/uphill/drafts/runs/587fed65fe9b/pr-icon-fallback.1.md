`TldrawUiIcon` no longer crashes when you render it outside a tldraw provider.

It used to read its icon URLs with `useAssetUrls()`, which throws `useAssetUrls must be used within an AssetUrlsProvider` if no provider exists. The standalone components in `@tldraw/commenting` render this icon, including `CommentsList`, `SendButton` and `ReactionPicker`. Because of the crash, they could not use the shared icon set. The package inlined its own SVG icons instead.

Now `TldrawUiIcon` calls a new internal hook, `useAssetUrlsOrDefaults()`. With no provider, the hook returns `defaultUiAssetUrls`. `<Tldraw>` starts from the same defaults. Rendering `<TldrawUiIcon icon="check" label="Check" />` with no provider shows the default icon. Inside a provider, nothing changes.

This unblocks moving `@tldraw/commenting` off its inline icons without requiring a provider for its standalone components. The move itself is not in this PR.

The new `TldrawUiIcon.test.tsx` checks the default URL with no provider, and a custom URL inside an `AssetUrlsProvider`.
