## Database

The server saves each room to its own SQLite database file in the `.rooms` directory. It creates the file the first time a client opens the room.

The server uses Node's built-in `node:sqlite` module through `NodeSqliteWrapper` and `SQLiteSyncStorage`. You don't install or compile a native module. You need Node.js 22.13 or later. On 22.12, `node:sqlite` still needs the `--experimental-sqlite` flag. On Node.js 22 and 24, it prints a one-time `ExperimentalWarning` when the server starts. You can ignore it.

Before a room id becomes a file name, the server replaces every character other than letters, digits, underscores, and hyphens with an underscore. If a client sends an id like `../../etc`, the file still lands in `.rooms`.

When the last client leaves a room, the server closes that room's database. The next client to join the room opens the file again.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
