Icons from the shared set no longer crash when you use them outside the editor.

Rendering `TldrawUiIcon` without `<Tldraw>` above it used to throw `useAssetUrls must be used within an AssetUrlsProvider`. The icon looked up its URLs with a hook that fails when no provider exists. The standalone components in the commenting package could not use the shared icons for that reason, so they drew their own inline SVGs.

When the icon finds no provider, it now uses the default asset URLs. These are the same URLs that `<Tldraw>` starts from. If you render `<TldrawUiIcon icon="check" label="Check" />` on its own, you see the normal check icon. Inside a provider nothing changes.

I added a small internal hook for the fallback and left `useAssetUrls` as it was. The new tests render the icon with and without a provider.

Now the commenting package can switch to the shared icons, and its users don't have to wrap anything in a provider.
