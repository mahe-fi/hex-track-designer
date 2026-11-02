# Contributing

Issues and pull requests are both welcome.

## Reporting a problem

Open an issue with the **Report a problem** form, and attach the layout that shows the problem: **Export** in the
designer saves it as a `.json` file. The steps are on the site's
[Reporting a problem](https://mahe-fi.github.io/hex-trak-designer/report.html) page. Security problems go privately,
as [SECURITY.md](SECURITY.md) describes.

## Ideas

For a new feature, a new tile or a new track system, open an issue first, so we can agree on it before you build it.
The plan and its milestones are in [docs/PLAN.md](docs/PLAN.md).

## Pull requests

1. Fork the repository and work on a branch named after the change.
2. Follow the rules in [AGENTS.md](AGENTS.md), the same for people and AI agents. In short: logic in plain, tested
   functions, not in UI components; metric units only; every test runs the real code against expected values from an
   independent source; a short comment on every exported function.
3. Set up the tools and run the checks as the [README](README.md#development) describes. Before you open the pull
   request, these must pass: `pnpm test:all`, `pnpm lint`, `pnpm build`, and `pnpm test:e2e` when the UI changed.
4. Keep commits self-contained, each passing the tests. Say in the pull request what it changes and why, and link the
   issue.

CI runs the same checks on every pull request.

## Licences

Contributions are accepted under the licences of the files they change: MIT for the code, CC BY-NC-SA 4.0 for the
printable models in `models/` and `test-fit/` (see the README).
