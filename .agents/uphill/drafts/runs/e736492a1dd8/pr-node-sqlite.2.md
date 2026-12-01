This PR moves two Node sync starter templates off a native module. `templates/simple-server-example` and `templates/socketio-server-example` now use Node's built-in `node:sqlite` instead of `better-sqlite3`, so they install and run without compiling anything. `NodeSqliteWrapper` already supports both drivers. Each template only changes its import and constructor.

### Before

Both templates depended on `better-sqlite3`, which is a native addon. To install a starter, you had to download a prebuilt binary or compile one with a C++ toolchain. The repo also had to allow the package's install script in `pnpm-workspace.yaml`.

### After

Each template opens its room database with `new DatabaseSync(path)` from `node:sqlite`. It then passes the database to `NodeSqliteWrapper` as before. Both templates no longer list `better-sqlite3` or `@types/better-sqlite3`. I also removed the `better-sqlite3: true` entry from `allowBuilds`, because nothing else in the repo uses the package. `NodeSqliteWrapper` and the sync docs still mention `better-sqlite3` because the SDK still supports it.

### Implementation notes

Both templates now declare `"engines": { "node": ">=22.13.0" }`. The repo root allows `>=22.12.0`, but Node 22.12 needs `--experimental-sqlite` to load `node:sqlite`. From 22.13 it works without a flag. I raised the minimum by one patch release instead of adding the flag to the dev scripts. The flag would do nothing on newer Node versions, and it would break the scripts if a later release removed it.

On Node 22 and 24, `node:sqlite` prints a one-time `ExperimentalWarning` at startup. I left it alone. Both `--no-warnings` and a `process.emitWarning` override would also hide unrelated warnings in a starter that people copy. The READMEs say the warning is expected and safe to ignore. Node 26 doesn't print it.

I left `apps/docs/content/docs/sync.mdx` alone. It only links to these templates and shows generic snippets that work with both drivers.

### Change type

- [x] `improvement`

### Test plan

1. Run `pnpm install`, then run `pnpm dev-server` in `templates/simple-server-example`.
2. Connect a client, or run `pnpm dev`. Draw something and check that `.rooms/<roomId>.db` exists.
3. Restart the server and reconnect. The drawing should still be there.
4. Repeat the steps for `templates/socketio-server-example`.

I ran steps 1 to 4 for both templates on Node 26. For the simple server I used a small throwaway client on a raw WebSocket, and for the other I used socket.io-client. The client pushed a page record and got `commit`. After a server restart, it reconnected and found the page in the connect hydrate. I couldn't run Node 22.13 or 24 locally, so the warning behavior there comes from Node's docs. CI runs on Node 24.17.

- [ ] Unit tests
- [ ] End to end tests

### Release notes

- The Node and socket.io sync server templates now use Node's built-in `node:sqlite` instead of `better-sqlite3`, so they no longer need a native module. They require Node.js 22.13 or later.
