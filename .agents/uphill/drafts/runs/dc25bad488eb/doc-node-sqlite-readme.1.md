## Database

The server saves each room to its own SQLite database file. The files go in the `.rooms` directory, which the server creates at startup. Room ids are sanitized before they become file names, so a room id can't point to a path outside that directory.

The server opens a room's database when it loads the room. It closes the database when the last client disconnects from that room. Storage uses the SQLite module that is built into Node.js, so you don't have to install or compile anything.

You need Node.js 22.13 or later, because older versions need the `--experimental-sqlite` flag. On Node.js 22 and 24, the server prints a one-time ExperimentalWarning at startup, and you can ignore it.

For a production example on Cloudflare, see `templates/sync-cloudflare`.
