## Database

Each room is saved to its own SQLite database file in the `.rooms` folder. The server creates the file when someone first opens the room.

Room ids are sanitized before they become file names. This stops a room id from reaching a path outside `.rooms`.

The server uses the SQLite module that is built into Node.js. You don't have to install or compile a native module. The server reaches it through `NodeSqliteWrapper` and `SQLiteSyncStorage`.

Node.js 22.13 or later is required. On 22.12, you must start the server with the `--experimental-sqlite` flag. On Node.js 22 and 24, you will see an experimental warning when the server starts. You can ignore it.

The server closes a room's database when the last client disconnects. For a production example on Cloudflare, see `templates/sync-cloudflare`.
