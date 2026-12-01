## Database

The server saves each room in its own SQLite database file in the `.rooms` directory. It creates the directory when it starts.

The server opens each file with `SQLiteSyncStorage` from @tldraw/sync-core, on top of Node's built-in `node:sqlite` module. You don't need to install or compile a native module.

You need Node.js 22.13 or later, because 22.12 still needs the `--experimental-sqlite` flag. Node.js 22 and 24 print an experimental warning for `node:sqlite` once at startup, and you can ignore it.

The server replaces every character in a room id except letters, digits, hyphens, and underscores before it uses the id as a file name. If a client sends an id with slashes or dots, the file still lands in `.rooms`.

When the last client leaves a room, the server closes that room's database. If a client joins the room later, the server opens the file again.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
