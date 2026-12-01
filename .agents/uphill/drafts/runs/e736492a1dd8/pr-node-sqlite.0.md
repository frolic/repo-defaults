The Node sync starter projects now install and run without compiling a native module. This PR moves `templates/simple-server-example` and `templates/socketio-server-example` from `better-sqlite3` to Node's built-in `node:sqlite`. `NodeSqliteWrapper` already supports both. Each template only changes its import and constructor.

### Before

Both templates used `better-sqlite3`, a native addon. To install a starter, you had to download a prebuilt binary or compile one with a C++ toolchain. The repo also had to allow the addon's install script in `pnpm-workspace.yaml`.

### After

Each template now opens its room database with `new DatabaseSync(path)` and passes it to `NodeSqliteWrapper` as before. I removed `better-sqlite3` and `@types/better-sqlite3` from both templates. I also removed `better-sqlite3: true` from `allowBuilds`, since nothing else in the repo uses it. `NodeSqliteWrapper` and the sync docs still mention `better-sqlite3` because the SDK still supports it.

### Implementation notes

Both templates now require Node 22.13 or later, set as `"engines": { "node": ">=22.13.0" }`. The repo root allows `>=22.12.0`, but 22.12 still needs `--experimental-sqlite` for `node:sqlite`. From 22.13 it works without a flag. I raised the minimum by one patch version instead of adding the flag to the dev scripts, because the flag would do nothing on newer Node versions and would break if a later release drops it.

Node 22 and 24 print an `ExperimentalWarning` once at startup when `node:sqlite` loads. I didn't suppress it, because `--no-warnings` or a `process.emitWarning` override would also hide unrelated warnings in a starter that people copy. The READMEs say the warning is expected and safe to ignore. Node 26 doesn't print it.

I left `apps/docs/content/docs/sync.mdx` alone. It only links to these templates and shows generic snippets that cover both drivers.

### Change type

- [x] `improvement`

### Test plan

1. `pnpm install`, then in `templates/simple-server-example` run `pnpm dev-server`.
2. Connect a client (or `pnpm dev`), draw something, and check that `.rooms/<roomId>.db` gets created.
3. Restart the server and reconnect. The drawing should still be there.
4. Repeat for `templates/socketio-server-example`.

I ran steps 1–4 for both templates on Node 26 with a small throwaway client (raw WebSocket for the simple server, socket.io-client for the other). It pushed a page record and got `commit`. After a server restart, it reconnected and found the page in the connect hydrate. I couldn't run Node 22.13 or 24 locally, so the warning behavior there comes from Node's docs. CI runs on 24.17.

- [ ] Unit tests
- [ ] End to end tests

### Release notes

- The Node and socket.io sync server templates now use Node's built-in `node:sqlite` instead of `better-sqlite3`, so they no longer need a native module. They require Node.js 22.13 or later.
