## Database

The server saves each room to its own SQLite file in the `.rooms` directory. It opens a room's file when the first client joins, and it creates the file if it's missing. When the last client disconnects, it closes the database.

Before a room id becomes a file name, the server replaces every character that isn't a letter, digit, underscore, or hyphen with an underscore. Because of this, a room id can't point to a path outside `.rooms`.

SQLite comes from the `node:sqlite` module that is built into Node. The server uses it through `NodeSqliteWrapper` and `SQLiteSyncStorage`, so there is nothing native to install or compile. It needs Node.js 22.13 or later, because 22.12 still wants the `--experimental-sqlite` flag. On Node.js 22 and 24, you will see an `ExperimentalWarning` once at startup. You can ignore it.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
