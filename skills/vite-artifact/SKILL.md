---
name: vite-artifact
description: Publish a Vite or other static site as a private Claude artifact, then turn each comment the reviewer sends to Claude into a live patch, a source edit, and a rebuild that republishes only the changed files. Use when someone wants to review a site by commenting on it, or asks for a live site review loop.
---

# Vite artifact

The reviewer reads the built site as a private multi-file artifact and comments on it with the artifact's own comments. Each comment they send to Claude wakes your session. A worker edits the source and writes a live patch, so the reviewer sees the change in seconds. A background build republishes only the changed files, and then each patch the build holds is deleted and its thread resolved.

A dev server can't serve the artifact, because the artifact frame blocks other hosts and a cloud container takes no inbound traffic. The artifact is the bridge: it holds the site, the comments, and a small db.

The skill has three files besides this one:

- `vite-artifact.mjs` builds the site, makes it work under the artifact's path, and lists the files that changed since the last publish.
- `live.js` reads the `patches` collection of the artifact db and applies each text or CSS patch on the page at once. The build adds it to every page.
- `worker.md` is the brief for the worker that handles one comment.

## Set up

1. Copy `config.example.json` to `~/vite-artifact/config.json` and fill it in. Keep the folder under your home folder, because `publish_files` doesn't attach files under `/tmp`. Set `VITE_ARTIFACT_DIR` to use another folder.
   - A plain Vite site builds with `--base ./`.
   - A site that needs an absolute base, such as Vocs, Waku, or another RSC site, builds with `/__artifact_base__` as its base. The script rewrites it to the artifact's path.
   - Leave out output files the reviewer doesn't need with `drop`, because an artifact holds at most 512 files.
   - If the build writes a random id into every page, set `buildIdPattern` to a regex whose first group is the id, such as `"_buildId":"([^"]+)"` for Waku. Otherwise every page changes on every build.
2. Run `node vite-artifact.mjs build`, publish (below), and run it again: it should list 0 changed files.
3. Declare the db with `declare_capabilities`: `{ "db": { "rules": [{ "path": "patches", "read": "view", "write": "owner" }] } }`. The first publish arms the wake for comments. If another session published the artifact, call `watch`.
4. Fill in the site's facts in a copy of `worker.md` at `~/vite-artifact/WORKER.md`: the slug, which file holds what, and the files a worker must not edit, such as generated pages.
5. Start `node vite-artifact.mjs watch` with `run_in_background`, and give the reviewer the link.

To publish, call `publish_files` once per batch in `~/vite-artifact/publish.json`. Give the first call of a new artifact a title and an icon. Give each later call the `slug` and the `base_version` from the call before, and give the last one `remove`. Then run `node vite-artifact.mjs published`.

## The loop

Notifications reach you only between turns, so keep each turn short and hand the work out.

- **A comment arrives.** Start one worker for it at once, in the background, with the brief from `~/vite-artifact/WORKER.md`, the slug, and the thread id. End your turn. Never batch comments, and never edit the source yourself.
- **The watch exits.** Publish, then list `patches` with `db_list`. For each patch updated before `builtAt` in `publish.json`, resolve its `thread` and delete the patch, because the build holds its change. A stale patch would hide a later edit to the same element. Then start the watch again.
- **A build fails.** The watch prints the end of the build log. Fix the source, or start a worker to fix it, and start the watch again. Don't publish.

Open pages move to each new version by themselves.

## Rules

- Each patch names its thread, and a worker writes it after the source edit. A patch written before `builtAt` is in that build, so the patch list is also the list of threads to resolve.
- A patch `text` sets the text of every element its selector matches, so the selector must match exactly one element. The anchor of a comment usually holds such a selector.
- Resolve a thread only when the reviewer can see the whole change. A worker resolves a question it answered. A thread that waits on the reviewer, such as a choice, stays open.
- Each worker commits its own edit, with the thread in the message. A commit per build would lose the wordings in between, and a reviewer often asks for an earlier one back.
- One worker per comment, so comments are handled in parallel. Workers re-read lines just before an edit, because other workers edit the same files.
- One build at a time. The watch waits until no file has changed for 3 seconds, so edits from several workers go into one build.

## Numbers from the first site

A docs site built with Vocs on Waku was the first user of this skill:

- A full build took about 45 s, in 5 Vite passes. Vite's watch mode crashed under Waku, so the watch rebuilds from scratch.
- With stable names, a one-line edit changed about 24 files of 300. Without them, it changed nearly all 300.
- A live patch showed on the page within seconds of the db write.
