## Database

The server saves each room to its own SQLite database file in the `.rooms` directory. It creates the directory and each file the first time it needs them.

The server sanitizes a room id before it uses the id as a file name. It replaces every character outside `a-z`, `A-Z`, `0-9`, `_`, and `-` with `_`, so no room id can reach a path outside `.rooms`.

The storage uses Node's built-in `node:sqlite` module through `NodeSqliteWrapper` and `SQLiteSyncStorage` from the tldraw sync-core package. You don't install or compile a native module.

You need Node.js 22.13 or later. On 22.12, `node:sqlite` still needs the `--experimental-sqlite` flag. On Node.js 22 and 24, the server prints a one-time `ExperimentalWarning` when it starts. You can ignore it.

The server closes a room's database when the last client disconnects. If a client connects to that room again, the server opens the file and loads the room from it.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
