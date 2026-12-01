## Database

The server saves each room to its own SQLite database file in the `.rooms` directory. It closes a room's database when the last client disconnects.

Room ids are sanitized before they become file names. If a client sends an id like `../x`, the file still ends up inside `.rooms`.

The server reads and writes SQLite through the `node:sqlite` module that comes with Node. You have nothing native to install or compile. `NodeSqliteWrapper` and `SQLiteSyncStorage` connect the module to the room.

You need Node.js 22.13 or later. On Node 22.12 the server runs only with the `--experimental-sqlite` flag. On Node.js 22 and 24 the server prints a one-time `ExperimentalWarning` at startup, which you can ignore.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
