This PR lets the Node sync starter projects install and run without compiling a native module. `templates/simple-server-example` and `templates/socketio-server-example` now use Node's built-in `node:sqlite` (`DatabaseSync`) instead of `better-sqlite3`. `NodeSqliteWrapper` already supports both drivers, so the change in each template is the import and the constructor.

### Before

Both templates depended on `better-sqlite3`, a native addon. To install a starter, you had to download a prebuilt binary or compile one with a C++ toolchain. The repo also had to allow the addon's install script in `pnpm-workspace.yaml`.

### After

Each template now opens its room database with `new DatabaseSync(path)` and passes it to `NodeSqliteWrapper` as before. I removed `better-sqlite3` and `@types/better-sqlite3` from both templates. I also removed the `better-sqlite3: true` entry from `allowBuilds`, because nothing else in the repo used it. The SDK still supports `better-sqlite3`, so `NodeSqliteWrapper` and the sync docs still mention it.

### Implementation notes

Both templates now declare `"engines": { "node": ">=22.13.0" }`. The repo root allows `>=22.12.0`, but Node 22.12 still needs `--experimental-sqlite` for `node:sqlite`. From 22.13 it works without a flag. I raised the minimum by one patch version instead of adding the flag to the dev scripts, because the flag would do nothing on newer Node versions and would break if a later release drops it.

On Node 22 and 24, `node:sqlite` prints an `ExperimentalWarning` once at startup. I didn't suppress it, because `--no-warnings` or a `process.emitWarning` override would also hide unrelated warnings in a starter that people copy. The READMEs say the warning is expected and safe to ignore. Node 26 doesn't print it.

I left `apps/docs/content/docs/sync.mdx` alone because it only links to these templates and shows generic snippets for both drivers.

### Change type

- [x] `improvement`

### Test plan

1. `pnpm install`, then in `templates/simple-server-example` run `pnpm dev-server`.
2. Connect a client (or `pnpm dev`), draw something, and check that `.rooms/<roomId>.db` gets created.
3. Restart the server and reconnect. The drawing should still be there.
4. Repeat for `templates/socketio-server-example`.

I ran steps 1–4 for both templates on Node 26 with a small throwaway client. It used a raw WebSocket for the simple server and socket.io-client for the other. The client pushed a page record and got `commit`. After a server restart, it reconnected and found the page in the connect hydrate. I couldn't run Node 22.13 or 24 locally, so the warning behavior there comes from Node's docs. CI runs on 24.17.

- [ ] Unit tests
- [ ] End to end tests

### Release notes

- The Node and socket.io sync server templates now use Node's built-in `node:sqlite` instead of `better-sqlite3`, so they no longer need a native module. They require Node.js 22.13 or later.
