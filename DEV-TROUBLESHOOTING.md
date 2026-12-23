# Development troubleshooting

`pnpm dev` starts the docs app with Vite. It regenerates the CLI manifest and the site figures first, and
nothing else: it does not clear caches, stop other processes or change how files are watched.

## The dev server or a build stops with exit code 143, 137 or "heap out of memory"

The machine ran out of memory, or the system stopped the process to free some.

1. Close other dev servers, Storybook and Playwright browsers.
2. Clear the caches and start again:

   ```bash
   pnpm clean
   pnpm dev
   ```

   `pnpm clean` removes `dist` and `node_modules/.cache`. Library builds also cache in `.angular`; it is
   safe to delete.

3. Run one heavy command at a time. `pnpm build:all` builds both sites in parallel; `pnpm build` and
   `pnpm build:recipes` build one.

`.npmrc` already gives every `pnpm` script a 4 GB heap (`node-options=--max-old-space-size=4096`). Raise it
there if a build reports "heap out of memory" and the machine has memory to spare; a higher limit does not
help when the system is the one stopping the process.

## The port is in use

Vite prints the port it chose. To pick one, or to find what holds it:

```bash
pnpm exec vite --config apps/web/vite.config.ts --port 5180
lsof -i :5173
```

## Changes are not picked up, or "too many open files" / `ENOSPC`

The system limit on watched files is too low for the repository.

- **Linux:** `sudo sysctl fs.inotify.max_user_watches=524288`. To keep it, put
  `fs.inotify.max_user_watches=524288` in a file under `/etc/sysctl.d/`.
- **macOS:** `ulimit -n 65536` in the shell that runs `pnpm dev` (add the line to `~/.zshrc` to keep it).

## Production build

`pnpm build` builds the docs site into `dist/analog/public`; `pnpm preview` serves it with Wrangler.
`pnpm build:prod` is an alias of `pnpm build`.

## Anything else

`specs/GUARDRAILS.md` has a table of known test, build and CLI errors with their fixes.
