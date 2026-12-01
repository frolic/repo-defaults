`TldrawUiIcon` no longer crashes when it renders outside `<Tldraw>` or `TldrawUiContextProvider`.

Before this change, the icon read its asset URLs through `useAssetUrls()`. That hook throws `useAssetUrls must be used within an AssetUrlsProvider` if there is no provider. So the standalone components in `@tldraw/commenting`, such as `CommentsList`, `SendButton` and `ReactionPicker`, could not use the shared icon set. The commenting package inlined its own SVG icons instead.

Now `TldrawUiIcon` calls a new internal hook, `useAssetUrlsOrDefaults()`. If there is no provider, it returns `defaultUiAssetUrls`, the same defaults that `<Tldraw>` starts from. Inside a provider, behaviour is unchanged. Rendering `<TldrawUiIcon icon="check" label="Check" />` with no provider now shows the default icon.

This unblocks moving `@tldraw/commenting` off its inline icons, because its standalone components no longer need a provider. That move is not part of this PR.

The new test file `TldrawUiIcon.test.tsx` covers both cases: default URLs with no provider, and custom URLs inside an `AssetUrlsProvider`.
