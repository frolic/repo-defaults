## Database

The server saves each room to its own SQLite database file in the `.rooms` directory. It closes a room's database when the last client disconnects from that room.

Before a room id becomes a file name, the server replaces every character except letters, digits, underscores, and hyphens with an underscore. That keeps a room id from pointing at a path outside `.rooms`.

The database is the SQLite module that comes with Node. The server reaches it through `NodeSqliteWrapper` and `SQLiteSyncStorage`, so you don't have to install or compile a native module.

You need Node.js 22.13 or later. On 22.12, `node:sqlite` still requires the `--experimental-sqlite` flag. On Node.js 22 and 24, the server prints a one-time `ExperimentalWarning` at startup, and you can ignore it.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
