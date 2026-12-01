## Database

The server saves each room to its own SQLite file in the `.rooms` directory. It creates the file the first time a client joins that room.

The server uses Node's built-in `node:sqlite` module through `NodeSqliteWrapper` and `SQLiteSyncStorage`. You don't have to install or compile a native module.

You need Node.js 22.13 or later. On 22.12, `node:sqlite` only works with the `--experimental-sqlite` flag. On Node.js 22 and 24, the server prints a one-time `ExperimentalWarning` at startup. You can ignore it.

Before a room id becomes a file name, the server replaces every character other than letters, digits, `_` and `-` with `_`. A room id can't reach a path outside `.rooms`. Two ids that differ only in replaced characters, such as `a/b` and `a_b`, share one file.

When the last client leaves a room, the server closes the room and its database. The next client to join that room reopens the file.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
