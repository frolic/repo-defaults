The Node sync starters no longer need a native module. This PR switches the simple server and socket.io templates from `better-sqlite3` to Node's built-in `node:sqlite`. `NodeSqliteWrapper` supports both, so each template changes only its import and constructor.

### Before

Both templates used a native SQLite addon, `better-sqlite3`. To install a starter, you downloaded a prebuilt binary or compiled one with a C++ toolchain. The repo also had to allow the addon's install script in `pnpm-workspace.yaml`.

### After

The templates now open each room database with `new DatabaseSync(path)` and pass it to `NodeSqliteWrapper` as before. I removed `better-sqlite3` and `@types/better-sqlite3` from both, and the `better-sqlite3: true` entry from `allowBuilds`. Nothing else in the repo used the addon. `NodeSqliteWrapper` and the sync docs still mention `better-sqlite3`, because the SDK still supports it.

### Implementation notes

Both templates now declare `"engines": { "node": ">=22.13.0" }`. The repo root allows `>=22.12.0`, but on 22.12 `node:sqlite` still needs `--experimental-sqlite`, and from 22.13 it works without a flag. I raised the minimum by one patch version instead of adding the flag to the dev scripts. On every newer Node the flag would do nothing, and it would break if a later release drops it.

On Node 22 and 24, `node:sqlite` prints a one-time `ExperimentalWarning` at startup. I didn't suppress it, because `--no-warnings` or a `process.emitWarning` override would also hide unrelated warnings in a starter people copy. The READMEs say the warning is expected and safe to ignore. Node 26 doesn't print it.

The docs in `apps/docs/content/docs/sync.mdx` are unchanged. They only link to these templates and show generic snippets that cover both drivers.

### Change type

- [x] `improvement`

### Test plan

1. `pnpm install`, then in `templates/simple-server-example` run `pnpm dev-server`.
2. Connect a client (or `pnpm dev`), draw something, and check that `.rooms/<roomId>.db` gets created.
3. Restart the server and reconnect. The drawing should still be there.
4. Repeat for `templates/socketio-server-example`.

I ran steps 1–4 for both templates on Node 26 with a small throwaway client: a raw WebSocket for the simple server and socket.io-client for the other. The client pushed a page record and got `commit`. After a server restart, it reconnected and found the page in the connect hydrate. I couldn't run Node 22.13 or 24 locally, so the warning behavior there comes from Node's docs. CI runs on 24.17.

- [ ] Unit tests
- [ ] End to end tests

### Release notes

- The Node and socket.io sync server templates now use Node's built-in `node:sqlite` instead of `better-sqlite3`, so they no longer need a native module. They require Node.js 22.13 or later.
