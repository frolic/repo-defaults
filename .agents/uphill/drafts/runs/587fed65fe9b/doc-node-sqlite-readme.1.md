## Database

This server saves each room in its own SQLite file. The files live in the `.rooms` directory, which the server creates on startup.

Room ids are sanitized before they become file names. The server turns any character that isn't a letter, digit, underscore, or hyphen into an underscore, so a room id can't point outside `.rooms`.

SQLite comes with Node.js as the node:sqlite module. The server talks to it through `NodeSqliteWrapper` and `SQLiteSyncStorage`. You don't have to install or compile a native module.

Use Node.js 22.13 or later. On 22.12 you must also pass the `--experimental-sqlite` flag.

Node.js 22 and 24 print an `ExperimentalWarning` once at startup, and you can ignore it.

The server closes a room's database when the last client leaves, and it opens the file again when someone rejoins.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
