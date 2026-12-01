## Database

The server saves each room to its own SQLite file in the `.rooms` directory. It sanitizes room ids before they become file names, which keeps a room id from reaching a path outside `.rooms`.

You have no native module to install or compile, because the server uses the `node:sqlite` module built into Node.js. It reaches that module through `NodeSqliteWrapper` and `SQLiteSyncStorage`.

The server needs Node.js 22.13 or later, and on 22.12 you have to start it with the `--experimental-sqlite` flag. Node.js 22 and 24 also print a one-time ExperimentalWarning when the server starts, and you can ignore it.

The server closes a room's database when the last client disconnects from that room. For a production example on Cloudflare, see `templates/sync-cloudflare`.
