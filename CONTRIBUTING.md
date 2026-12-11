# Contributing to Volt UI

Thanks for helping improve Volt UI. Bug fixes, accessibility improvements,
tests and documentation are always welcome.

## Setup

1. Fork and clone the repository.
2. Install Node 22.22.3+ (or 24.15+) and pnpm 10: the root `engines` range.
3. Run `pnpm install`.
4. Run `pnpm dev` for the docs application, or `pnpm storybook` for the component reference (stories, controls and the accessibility panel; theme and viewport switches are in the toolbar).

## Before opening a pull request

```bash
pnpm lint
pnpm typecheck
pnpm check:ai-docs
pnpm test:coverage
pnpm build:lib
pnpm test:e2e:ci
pnpm test:e2e:consumer
pnpm typecheck:storybook && pnpm check:storybook   # when you touched a component
```

`pnpm test:all` runs the same complete verification locally.

## Components

1. Add or edit source under `packages/volt/src/lib/components/<name>/`.
2. Export new public APIs from `packages/volt/src/public-api.ts`.
3. Add a real colocated `*.spec.ts` using Testing Library or TestBed.
4. Update the docs page under
   `src/app/pages/(components-docs)/docs/components/`.
5. Update snippets and AI references required by `AGENTS.md`.
6. Run `pnpm manifest` after component source changes.
7. Add or update `stories/components/<name>.stories.ts` and the entry in `stories/_docs/component-guides.mjs`, then run `pnpm generate:storybook-docs`.

Use standalone components, `OnPush`, signal APIs and semantic Tailwind utilities.
Boolean inputs must use `booleanAttribute`. Accessibility and keyboard contracts
are part of the component API, not optional polish.

## Commits and pull requests

Use Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`,
`chore:`). Keep pull requests focused, describe the user-visible behavior and
include tests for regressions. Update `CHANGELOG.md` for notable user-facing
changes.

By participating, you agree to follow [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md).
Security reports must follow [SECURITY.md](./SECURITY.md), not public issues.
