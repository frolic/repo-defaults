## Database

The server saves each room to its own SQLite file in the `.rooms` directory. It creates the file when the first client opens the room and closes it when the last client disconnects.

To turn a room id into a file name, the server replaces every character except letters, digits, `_`, and `-` with `_`. This keeps an id from pointing outside `.rooms`. If two ids differ only in those characters, they share one room.

SQLite comes from Node's built-in `node:sqlite` module, used through `NodeSqliteWrapper` and `SQLiteSyncStorage`. You don't need to install or compile a native module.

You need Node.js 22.13 or later. On 22.12, `node:sqlite` still needs the `--experimental-sqlite` flag. On Node.js 22 and 24, the server prints an ExperimentalWarning once at startup, which you can ignore.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
