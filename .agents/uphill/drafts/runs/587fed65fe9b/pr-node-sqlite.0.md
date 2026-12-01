The Node sync starters no longer need a native module. This PR switches `templates/simple-server-example` and `templates/socketio-server-example` from `better-sqlite3` to Node's built-in `node:sqlite`. `NodeSqliteWrapper` already supports both drivers. Each template needs only a new import and constructor.

### Before

Both templates used `better-sqlite3`, which is a native addon. To install a starter, you had to download a prebuilt binary or compile one with a C++ toolchain. The repo also had to allow the addon's install script in `pnpm-workspace.yaml`.

### After

Both templates now open their room database with `new DatabaseSync(path)` and pass it to `NodeSqliteWrapper` as before. I removed `better-sqlite3` and its types from both templates. I also removed its entry from `allowBuilds`. Nothing else in the repo used it. `NodeSqliteWrapper` and the sync docs still mention `better-sqlite3` because the SDK still supports it.

### Implementation notes

Both templates now declare `"engines": { "node": ">=22.13.0" }`. The repo root allows `>=22.12.0`. On Node 22.12, `node:sqlite` still needs `--experimental-sqlite`, but from 22.13 it works without a flag. I raised the minimum by one patch version instead of adding the flag to the dev scripts. On every newer Node the flag would do nothing, and it would break the scripts if a later release dropped it.

On Node 22 and 24, `node:sqlite` prints a one-time experimental warning at startup. I didn't suppress it, because `--no-warnings` or a `process.emitWarning` override would also hide unrelated warnings in a starter that people copy. The READMEs say the warning is expected and safe to ignore. Node 26 doesn't print it.

I left `apps/docs/content/docs/sync.mdx` unchanged. It only links to these templates and shows generic snippets that work with both drivers.

### Change type

- [x] `improvement`

### Test plan

1. `pnpm install`, then in `templates/simple-server-example` run `pnpm dev-server`.
2. Connect a client (or `pnpm dev`), draw something, and check that `.rooms/<roomId>.db` gets created.
3. Restart the server and reconnect. The drawing should still be there.
4. Repeat for `templates/socketio-server-example`.

I ran steps 1–4 for both templates on Node 26 with a small throwaway client (raw WebSocket for the simple server, socket.io-client for the other). It pushed a page record, got `commit`, then after a server restart reconnected and found the page in the connect hydrate. I couldn't run Node 22.13 or 24 locally, so the warning behavior there comes from Node's docs. CI runs on 24.17.

- [ ] Unit tests
- [ ] End to end tests

### Release notes

- The Node and socket.io sync server templates now use Node's built-in `node:sqlite` instead of `better-sqlite3`, so they no longer need a native module. They require Node.js 22.13 or later.
