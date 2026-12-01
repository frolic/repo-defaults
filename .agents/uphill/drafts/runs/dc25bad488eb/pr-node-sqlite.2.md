This PR moves the Node sync starter templates off a native database module, so they install and run without a compiler. Both the simple server and the socket.io server now use Node's built-in `node:sqlite` instead of `better-sqlite3`. `NodeSqliteWrapper` already supports both, so each template only changes its import and constructor.

### Before

Both templates depended on `better-sqlite3`, a native addon. Installing a starter meant downloading a prebuilt binary or compiling one with a C++ toolchain. The repo also had to allow the addon's install script in `pnpm-workspace.yaml`.

### After

Each template opens its room database with `new DatabaseSync(path)` from `node:sqlite` and passes it to `NodeSqliteWrapper` as before. Both templates drop `better-sqlite3` and `@types/better-sqlite3`, and the `better-sqlite3: true` entry is gone from `allowBuilds`. Nothing else in the repo used it. `NodeSqliteWrapper` and the sync docs still mention `better-sqlite3` because the SDK still supports it.

### Implementation notes

Both templates now declare `"engines": { "node": ">=22.13.0" }`. The repo root allows `>=22.12.0`, but Node 22.12 still needs `--experimental-sqlite` for `node:sqlite`, and 22.13 runs it without a flag. I raised the minimum by one patch version instead of adding the flag to the dev scripts. The flag would do nothing on newer Node versions and would break if a later release removes it.

On Node 22 and 24, `node:sqlite` prints a one-time `ExperimentalWarning` at startup. I left it visible because `--no-warnings` or a `process.emitWarning` override would also hide unrelated warnings in a starter people copy. The READMEs say the warning is expected and safe to ignore. Node 26 doesn't print it.

The sync docs in `apps/docs/content/docs/sync.mdx` only link to these templates and show generic snippets for both drivers, so they are unchanged.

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
