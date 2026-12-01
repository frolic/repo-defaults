The shared icon component no longer crashes when you render it outside `<Tldraw>`. It shows the default icon instead.

The icon used to read its asset URLs with `useAssetUrls()`. That hook throws "useAssetUrls must be used within an AssetUrlsProvider" when there is no provider. So standalone components in `@tldraw/commenting`, like `CommentsList` and `SendButton`, could not use the shared icons. The package inlined its own SVGs instead.

`TldrawUiIcon` now reads its URLs from a new internal hook, `useAssetUrlsOrDefaults()`. Without a provider the hook returns `defaultUiAssetUrls`, the defaults that `<Tldraw>` starts from. Inside a provider nothing changes. If you render `<TldrawUiIcon icon="check" label="Check" />` with no provider, you now get the default check icon.

This lets `@tldraw/commenting` move off its inline icons without requiring a provider for its standalone components. That move is not part of this PR.

The new test file covers both paths: default URLs with no provider, and custom URLs inside an `AssetUrlsProvider`.
