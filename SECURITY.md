# Security

Hex Track Designer runs entirely in your browser. It has no server and no accounts, and it sends nothing anywhere: layouts
stay in the browser's own storage until you export them as files.

## Reporting a vulnerability

Please report security problems privately, through GitHub's private vulnerability reporting: on the repository's
**Security** tab, choose **Report a vulnerability**. Don't open a public issue for them.

Useful to include: what an attacker could do, and how to reproduce it (for example a layout file that triggers it).
Reports are read by the maintainer, who will answer and, if the report holds, fix it and credit you unless you'd rather
not be named.

## What counts

- Anything that runs code or injects content through an imported layout file, or through anything else the app reads.
- A layout file that makes the app hang or crash, beyond what its size explains.
- Problems in the published site (its Content Security Policy, its dependencies) or in the repository's workflows.

Vulnerabilities in a dependency are welcome too, but report them to that project first; Dependabot alerts cover the
known ones here.
