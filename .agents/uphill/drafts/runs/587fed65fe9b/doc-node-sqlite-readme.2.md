## Database

The server saves each room to its own SQLite database file in the `.rooms` directory.

It reads and writes these files with the SQLite module built into Node. Nothing native has to be installed or compiled. The module is `node:sqlite`, and the server reaches it through `NodeSqliteWrapper` and `SQLiteSyncStorage`.

You need Node.js 22.13 or later. On 22.12 you have to start the server with the `--experimental-sqlite` flag. On Node 22 and 24 you will see a one-time warning at startup, and you can ignore it.

Room ids are sanitized before they become file names. Any character other than a letter, digit, underscore or hyphen turns into an underscore. A client that asks for the room `../../etc/passwd` gets `______etc_passwd.db` inside `.rooms`, never a path outside it.

When the last client leaves a room, the server closes that room's database.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
