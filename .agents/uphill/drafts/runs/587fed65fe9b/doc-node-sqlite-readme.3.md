## Database

The server saves each room to its own SQLite database file in the `.rooms` directory. It creates the directory and the files if they don't exist.

Before the server uses a room id as a file name, it replaces every character except letters, digits, underscores, and hyphens with an underscore. This keeps a room id from reaching a path outside `.rooms`.

The storage uses the SQLite module built into Node.js. You don't install or compile anything native. In the code, `NodeSqliteWrapper` and `SQLiteSyncStorage` connect that module to the sync room.

You need Node.js 22.13 or later. On 22.12 you must also start the server with the `--experimental-sqlite` flag. On Node.js 22 and 24, the server prints a one-time warning about the experimental module when it starts. You can ignore it.

When the last client leaves a room, the server closes that room's database.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
