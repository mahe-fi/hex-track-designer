# HEX TRAK Planner

A browser app for designing HEX TRAK layouts. You place hexagonal modules carrying KATO Unitrack (N scale) on a hex grid,
rotate them, and get a live list of the Unitrack pieces to buy.

See [docs/PLAN.md](docs/PLAN.md) for the domain model, the scope of each phase and the milestones.

## Development

Requires Node (version in `.nvmrc`, use `nvm use`) and pnpm (via corepack: `corepack enable pnpm`).

```sh
pnpm install
pnpm dev            # dev server
pnpm test           # unit tests (about 1 s; skips the slow research search)
pnpm test:all       # every test, including the research search (about 15 s)
pnpm test:research  # only the research search
pnpm research       # regenerate docs/research from the current catalog
pnpm build          # typecheck + production build
pnpm lint
```
