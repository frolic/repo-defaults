## Database

The server saves each room to its own SQLite file in the `.rooms` directory.

`makeOrLoadRoom` opens `.rooms/<roomId>.db` when the first client joins a room. SQLite creates the file if it doesn't exist. The database closes when the last client disconnects.

Before the server builds the file name, it replaces every character in the room id that isn't a letter, digit, `_` or `-` with `_`. This keeps every database inside `.rooms`.

The server uses Node's built-in `node:sqlite` module. Because it goes through `NodeSqliteWrapper` and `SQLiteSyncStorage`, you have no native module to install or compile.

You need Node.js 22.13 or later. On 22.12, you must also pass `--experimental-sqlite`.

On Node.js 22 and 24, the server prints an `ExperimentalWarning` when it starts. You can ignore it.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
