# Contributing

Issues and pull requests are both welcome.

## Reporting a problem

Open an issue with the **Report a problem** form, and attach the layout that shows the problem: **Export** in the
designer saves it as a `.json` file. The steps are on the site's
[Reporting a problem](https://mahe-fi.github.io/hex-track-designer/report.html) page. Security problems go privately,
as [SECURITY.md](SECURITY.md) describes.

## Ideas and the roadmap

For a new feature, a new tile, a new hex system or a new track system, open an issue first, so we can agree on it before you build it.

The roadmap lives in the [issues](https://github.com/mahe-fi/hex-track-designer/issues), not in the repository's
documents: those describe the project as it is now ([docs/README.md](docs/README.md)). An issue holds the whole design of
its piece of work: the goal, what is settled, the open questions, a task list, and what it waits for.

**Labels.** Each roadmap issue has one type label and one status label:

- *Type:* `enhancement` (a feature), `research` (finding facts or searching for track that fits), `documentation`,
  `test-fit` (checking tiles on real track), `bug`. `owner` marks work only the repository owner can do: contacting
  people, repository settings, buying track.
- *Status,* where the design stands:

  | Label | Meaning | Moves on when |
  |---|---|---|
  | `status: idea` | wanted, not designed yet | someone writes the design into the issue |
  | `status: needs clarification` | the design waits for answers: a decision by the owner, or a reply from outside | the answers are written into the issue |
  | `status: needs study` | the design waits for research, measurements or a test fit (often another issue) | the findings are written into the issue |
  | `status: ready` | designed: the issue says what to build and how to check it | work starts (a linked pull request) |
  | `status: blocked` | designed, but waits for another issue or an outside event before it can start | that is done |

  An issue in progress keeps `status: ready`; its pull request says `Closes #N`. Bugs need no status label.

**Milestones** group the issues by phase (Phase 7: OpenSCAD customizer, Test fits…). A larger piece of work has a parent
issue holding the shared design, with its steps as sub-issues. Ideas not yet scheduled have no milestone.

When work changes the design or turns up something new, update the issue (or open one), not a document in the
repository. When it lands, update the documents that describe the current state.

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
