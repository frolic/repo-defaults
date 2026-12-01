The Node sync starters now install and run without compiling a native module. This PR switches `templates/simple-server-example` and `templates/socketio-server-example` from `better-sqlite3` to Node's built-in `node:sqlite`. `NodeSqliteWrapper` already supports both drivers. Each template only needs a new import and constructor.

### Before

Both templates depended on `better-sqlite3`, a native addon. To install a starter, you had to download a prebuilt binary or compile one with a C++ toolchain. The repo also had to allow the install script in `pnpm-workspace.yaml`.

### After

Each template now opens its room database with `new DatabaseSync(path)`. It passes the database to `NodeSqliteWrapper` as before. Both templates drop `better-sqlite3` and `@types/better-sqlite3`. The `allowBuilds` entry for it is gone too. Nothing else in the repo used it. `NodeSqliteWrapper` and the sync docs still mention `better-sqlite3` because the SDK still supports it.

### Implementation notes

Both templates now declare `"engines": { "node": ">=22.13.0" }`. The repo root allows `>=22.12.0`. On 22.12, `node:sqlite` still needs `--experimental-sqlite`. From 22.13 it works without a flag. I raised the minimum by one patch instead of adding the flag to the dev scripts, because the flag would do nothing on newer Node versions and would break if a later release drops it.

Node 22 and 24 print an `ExperimentalWarning` once at startup. I didn't suppress it, because `--no-warnings` or a `process.emitWarning` override would also hide unrelated warnings in a starter that people copy. The READMEs say the warning is expected and safe to ignore. Node 26 doesn't print it.

The docs in `apps/docs/content/docs/sync.mdx` stay unchanged. They only link to these templates and show generic snippets for both drivers.

### Change type

- [x] `improvement`

### Test plan

1. Run `pnpm install`, then run `pnpm dev-server` in `templates/simple-server-example`.
2. Connect a client (or run `pnpm dev`), draw something, and check that `.rooms/<roomId>.db` gets created.
3. Restart the server and reconnect. The drawing should still be there.
4. Repeat for `templates/socketio-server-example`.

I ran steps 1–4 for both templates on Node 26 with a small throwaway client: a raw WebSocket for the simple server and socket.io-client for the other. The client pushed a page record and got `commit`. After a server restart, it reconnected and found the page in the connect hydrate. I couldn't run Node 22.13 or 24 locally, so the warning behavior there comes from Node's docs. CI runs on 24.17.

- [ ] Unit tests
- [ ] End to end tests

### Release notes

- The Node and socket.io sync server templates now use Node's built-in `node:sqlite` instead of `better-sqlite3`, so they no longer need a native module. They require Node.js 22.13 or later.
