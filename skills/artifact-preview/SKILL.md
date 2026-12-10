---
name: artifact-preview
description: Publish a static or Vite site as a private Claude artifact, then turn each comment the reviewer sends to Claude into a source edit, a live patch, and a rebuild that republishes only the changed files. Use when someone wants to review a site by commenting on it, or asks for a live site review loop.
---

# Artifact preview

The reviewer reads the built site as a private multi-file artifact and comments on it with the artifact's own comments. Each comment they send to Claude wakes your session. A worker edits the source and writes a live patch, so the reviewer sees the change in seconds. A background loop rebuilds and republishes only the changed files, and the patch is deleted once the build holds the change.

A dev server can't serve the artifact, because the artifact frame blocks other hosts and a cloud container takes no inbound traffic. The artifact is the bridge: it holds the site, the comments, and a small db.

The scripts are in `scripts/`, next to this file:

| Script              | What it does                                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.example.sh` | The settings for one site: its folder, build command, output folder, and watched paths.                                                                 |
| `prepare.sh`        | Builds once under a lock, fixes the paths, makes the file names stable, and writes `publish.json` with the changed files.                               |
| `loop.sh`           | Waits for a source change after the last build, then runs `prepare.sh` once. Run it in the background, so its exit wakes you.                           |
| `relocate.mjs`      | Makes the build work under the artifact's path, which holds the version id (`/_f/<version>/`), and adds `live.js` to every page.                        |
| `stabilize.mjs`     | Renames hashed assets to stable names and pins a random build id, so a rebuild changes only the files whose content changed.                            |
| `changed.mjs`       | Lists the files changed since the last publish, in batches of 256 for `publish_files`. Run it with `--published` after each publish to keep the hashes. |
| `live.js`           | Reads the `patches` collection of the artifact db and applies each text or CSS patch on the page at once.                                               |
| `worker.md`         | The brief for the worker that handles one comment.                                                                                                      |

## Set up

1. Copy `config.example.sh` to `~/artifact-preview/config.sh` and fill it in. The working folder must be under your home folder, because `publish_files` doesn't attach files under `/tmp`. Set `PREVIEW_DIR` to use another folder.
2. Make the build work under any path:
   - A plain Vite site builds with `--base ./`. Nothing else is needed.
   - A site that needs an absolute base, such as Vocs, Waku, or another RSC site, builds with the placeholder `/__artifact_base__` as its base. `relocate.mjs` rewrites HTML and CSS to relative paths, has JS read the base at runtime, and rewrites streamed RSC text in the page.
   - Leave out output files the reviewer doesn't need with `DROP`, because an artifact holds at most 512 files.
   - If the build writes a random id into every page, set `BUILD_ID_PATTERN`, or every page changes on every build.
3. Run `scripts/prepare.sh` and check the summary: on a second run with no source change, `0 changed`.
4. Publish with `publish_files`: one call per batch of `publish.json`. Give the first call a title and an icon. Give each later call the `slug` and the `base_version` from the call before, and give the last one `remove`. Then run `node scripts/changed.mjs --published ~/artifact-preview/hashes.json`.
5. Declare the db with `declare_capabilities`: `{ "db": { "rules": [{ "path": "patches", "read": "view", "write": "owner" }] } }`. A publish arms the wake for comments on that artifact. If another session published it, call `watch`.
6. Fill in the site's facts in a copy of `worker.md`: the slug, which file holds what, and the files a worker must not edit (generated pages). Save it as `~/artifact-preview/WORKER.md`.
7. Start `scripts/loop.sh` with `run_in_background`, and give the reviewer the link.

## The loop

Notifications reach you only between turns, so keep each turn short and hand the work out.

- **A comment arrives.** Start one worker for it at once, with the brief from `~/artifact-preview/WORKER.md` and the slug and thread id. Run it in the background, and end your turn. Never batch comments or wait for a second one, and never edit the source yourself.
- **`loop.sh` exits.** Publish `publish.json` to the same slug, with `base_version` from your last publish, and run `changed.mjs --published`. Then:
  1. Resolve each thread listed in `~/artifact-preview/pending-resolve.txt` whose change this build holds, and remove it from the list.
  2. Delete each patch in `patches` whose change this build holds. A stale patch hides a later source edit to the same element.
  3. Start `loop.sh` again in the background.
- **A build fails.** `prepare.sh` prints the end of the build log. Fix the source or start a worker to fix it, and start the loop again. Don't publish the failed output.

Open pages move to each new version by themselves. A reviewer who reloads during a publish can see a page from the version before.

## Rules

- Write the live patch first, so the reviewer sees the change before the build. A patch `text` sets the text of every element its selector matches, so the selector must match exactly one element. The anchor of a comment usually holds such a selector.
- Resolve a thread only when the reviewer can see the whole change. Leave it open when it waits on the reviewer: a choice, or a question back to them.
- One worker per comment, so comments are handled in parallel. Workers re-read lines just before an edit, because other workers edit the same files.
- One build at a time. The lock in `prepare.sh` holds a second build until the first ends, and `loop.sh` waits 3 seconds after a change so that edits from several workers go into one build.
- `publish_files` takes at most 256 files per call, and an artifact holds at most 512.

## Numbers from the first site

A docs site built with Vocs on Waku, as the first user of this skill:

- A full build took about 45 s, in 5 Vite passes. Vite's watch mode crashed under Waku, so the loop rebuilds from scratch.
- With stable names, a one-line edit changed about 24 files of 300. Without them, it changed nearly all 300.
- A live patch showed on the page within a few seconds of the db write.
