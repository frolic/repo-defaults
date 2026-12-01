## Database

The server saves each room to its own SQLite database file in the `.rooms` directory. If a room has no file yet, the server creates one when the room first loads.

Before a room id becomes a file name, the server replaces each character that isn't a letter, a digit, `_` or `-` with `_`. A room id can't reach a path outside `.rooms`.

The server opens the file with Node's built-in `node:sqlite` module, through `NodeSqliteWrapper` and `SQLiteSyncStorage`. You don't install or compile a native module.

A room's database closes when its last client disconnects. The next client to join the room opens it again.

### Requirements

You need Node.js 22.13 or later. On Node.js 22.12, `node:sqlite` still needs the `--experimental-sqlite` flag.

On Node.js 22 and 24, `node:sqlite` prints an `ExperimentalWarning` once when the server starts. You can ignore it.

### Production

This storage suits a local example. For a production setup on Cloudflare, see `templates/sync-cloudflare`.
