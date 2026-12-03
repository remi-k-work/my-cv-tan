# Conventions

Working agreements this repo follows but no config file states.

## Gates

`.vite-hooks/pre-commit` runs `vp staged` — format, lint and types on the files you commit, with format fixed automatically. `VP_GIT_HOOKS=0` bypasses one command; delete the file to drop the gate. `npm install` runs `prepare`, which sets `core.hooksPath`, so a fresh clone is wired on install.

## Moving files

`gt` resolves translations by hash, so a move changes no copy — but the key order in `src/_gt/*.json` follows the order GT scans sources in. Renaming or relocating a file that contains `msg()` changes the committed dictionaries and turns `npm run gt:check` red. Run `npm run gt:generate` and commit the result; red right after a pure file move is this, not a copy regression.
