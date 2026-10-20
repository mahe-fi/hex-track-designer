# HEX TRAK Planner

A browser app for designing HEX TRAK layouts. You place hexagonal modules carrying KATO Unitrack (N scale) on a hex grid,
rotate them, and get a live list of the Unitrack pieces to buy.

See [docs/PLAN.md](docs/PLAN.md) for the domain model, the scope of each phase and the milestones.

## Development

Requires Node (version in `.nvmrc`, use `nvm use`) and pnpm (via corepack: `corepack enable pnpm`).

```sh
pnpm install
pnpm dev        # dev server
pnpm test       # unit tests
pnpm build      # typecheck + production build
pnpm lint
```
