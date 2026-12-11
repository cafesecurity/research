# Café Security Research

Open, reproducible research and practical guides on AI and cybersecurity.

Each study here publishes its raw findings and its method, not just its conclusions. Every finding is a numbered claim with its evidence, so you can check it, challenge it or build on it. Reports, videos and tools are made from the claims, and a correction to a claim reaches all of them. The guides and references are written to the same standard: every fact is dated and linked to its source.

Everything is published at [research.cafesecurity.com](https://research.cafesecurity.com/).

## What's here

| Topic | What it is | On the site | Status |
| --- | --- | --- | --- |
| [The AI risk map, and CIA and FBI](site/pages/framework/) | The two models the video series uses: a map of AI risks by who is driving them and who is harmed first, and Feed, Behaviour and Impact for AI systems, beside the CIA triad. With every case graded for how well the AI's part is shown, and a dated commentary on AI-assisted attacks in autumn 2026. Data in `site/data/framework.json`. | [/framework/](https://research.cafesecurity.com/framework/) | Framework v1.0, 10 Dec 2026 |
| [ARTEX: what the code says](studies/artex-2026-11/) | A study of the source code of ARTEX, the AI hacking tool the FBI warned about in November 2026: how it works, its safety features, and how to spot it. With guides for four audiences, a readiness planner, and Sigma, YARA and query detections. | [/artex/](https://research.cafesecurity.com/artex/) | Study, v1.3, 23 Nov 2026 |
| [Post-quantum migration](site/pages/pqc/) | What a quantum computer would break, how close it is, and an eight-step migration plan mapped to NSA, NCSC, EU and ASD guidance. With a one-page plan builder, cheat sheets, a board brief, six interactive demos, and dated threat meters. | [/pqc/](https://research.cafesecurity.com/pqc/) | Guide, 3 Dec 2026 |
| [Lean and machine-checked proofs](site/pages/proofs/) | What a machine-checked proof shows, why AI writing proofs matters, how AWS and Microsoft use Lean proofs for authorisation and cryptography code, what adopting Lean costs a team, free courses, and what to ask about claims of formal verification. Arranged as what, why and how. Five Lean examples compiled in CI (`site/data/proofs/`, `scripts/check_lean_examples.py`) and two in-page demos. Data in `site/data/proofs.json`. | [/proofs/](https://research.cafesecurity.com/proofs/) | Guide, 11 Dec 2026 |
| [MCP Security Guide](https://github.com/cafesecurity/mcp-security-guide) | How to build a Model Context Protocol server safely, from the decision to build one to switching it off. Kept in its own repository and published here at a pinned commit. | [/mcp/](https://research.cafesecurity.com/mcp/) | Guide, v1.0.1 |
| [AI glossary, with a security lens](site/pages/glossary/) | Plain-English definitions of AI terms, each with why it matters to security and the question to ask, filtered by audience. | [/glossary/](https://research.cafesecurity.com/glossary/) | Reference, 27 Nov 2026 |

## How the research works

- **Evidence first.** Every finding is a claim in a study's `claims.yaml`, with a status (`code`, `source`, `secondary`, `inference` or `open`) and its evidence: a file, line range and commit for code, or a public source.
- **Reproducible.** `scripts/check_claims.py` re-checks every code claim against your own copies of the pinned sources. This repository never contains or downloads the tools under review.
- **Open to scrutiny.** Anyone can challenge a claim, add evidence or report a mistake (see [CONTRIBUTING.md](CONTRIBUTING.md)).
- **Corrections in public.** Each study keeps a `CORRECTIONS.md`, including corrections made before publication.
- **Dated sources for the guides.** The post-quantum guide keeps its facts as data (`site/data/pqc.json`: threat meters, deadlines, figures and a change log) with a source for each (`site/data/pqc_sources.json`). The pages are generated from that data, so a reviewed fact changes everywhere at once, and each review is recorded in the change log.
- **Defensive.** Studies publish what defenders need and leave out what would mainly help attackers (see [PUBLICATION_POLICY.md](PUBLICATION_POLICY.md)).

## Layout

```
studies/<study>/
  README.md        summary, key findings, how to check and cite
  claims.yaml      the claims and their evidence (source of truth)
  faq.yaml         plain answers to common questions, citing claim IDs
  METHODOLOGY.md   what was reviewed, how, and how to reproduce it
  CORRECTIONS.md   every correction, with what changed
  reports/         outputs for different readers, citing claim IDs
  indicators/      detections (Sigma, YARA, ATT&CK mapping, queries), where a study has them
site/
  pages/           the website's own pages: home, about, the ARTEX guides, pqc/, glossary/
  data/            data the pages are generated from (the post-quantum guide)
  assets/          styles, fonts, brand marks and page scripts (claims explorer,
                   readiness planner, glossary, post-quantum plan builder and demos)
  guides.json      guides published from other repositories, pinned to a commit
  overrides/       theme overrides
scripts/           build and checking tools (Python, MIT)
tests/             tests for the post-quantum plan builder, demos and data (Node)
mkdocs.yml         website configuration
wrangler.jsonc     hosting on Cloudflare
```

## The website

`scripts/build_site.py` turns the studies into the source of research.cafesecurity.com: it links every claim ID to the claims explorer, renders each study's claims and FAQ as pages, and fails on unknown claim IDs or broken links. To build it locally:

```sh
pip install -r site/requirements.txt
python3 scripts/build_site.py && mkdocs build --strict   # output in _site/
```

`scripts/pqc_site.py` renders the post-quantum guide's data into its pages at build time (the threat meters, deadlines, figures, change log, sources and the guidance mapping, each from an HTML comment marker such as `<!--pqc:meters-->`) and writes the same data to `assets/javascripts/pqc-data.js` for the plan builder. The build fails if a marker or a source ID is unknown. The guide has its own tests, which the GitHub check also runs:

```sh
node --test tests/pqc.test.mjs tests/pqb.test.mjs   # tested with Node 22
```

The cheat sheet at `/pqc/cheatsheets/` and its A4 PDF are made from one file, `site/data/pqc_cheatsheet.json`, by `scripts/pqc_cheatsheet.py`. The PDF is committed, because the hosting build has no browser; after changing the sheet or the dated data, remake it and commit it:

```sh
pip install -r scripts/requirements.txt && python -m playwright install chromium
python3 scripts/pqc_cheatsheet_pdf.py        # writes site/pages/pqc/pqc-cheat-sheet.pdf
python3 scripts/check_cheatsheet_pdf.py      # what the GitHub check runs
```

The plan builder runs entirely in the browser. A profile is saved in the browser's local storage, and a shared link carries it after `#p=` in the address, a part that browsers don't send to the server.

The machine-checked proofs guide at `/proofs/` quotes Lean code and Lean's output. Both come from `site/data/proofs/` (the build cuts each example out of `Examples.lean`), and `scripts/check_lean_examples.py` compiles them with the Lean version in `lean-toolchain` and fails if the output differs from `Examples.expected`. It also compiles the payments example (`Ledger.lean`, checked against `Ledger.expected`) and runs a differential test of its program against the Python in `payments.py` on 3,000 inputs. The GitHub check runs it on every pull request; locally it needs Lean installed (for example with elan).

Each study has a short address on the site (`/artex/` for `studies/artex-2026-11/`), set in `STUDY_PATHS` in the build script. Old addresses are redirected in `site/pages/_redirects`.

**Guides from other repositories.** `site/guides.json` lists guides published on the site from their own repositories, each pinned to a commit. The build fetches that commit (into `.cache/`, which git ignores) and publishes it under the guide's key, so the MCP Security Guide appears at `/mcp/`. Links to the guide's other files, such as its scripts and skills, point to GitHub at the release tag (or the commit, if no tag is set). To publish a newer version, change the commit and tag in `guides.json` (the build checks that the tag points at the commit). To preview local edits to a guide, set `GUIDE_DIR_MCP` to your checkout.

The site is hosted on Cloudflare as a Workers static-assets site. Cloudflare runs the same build on every push, deploys `main` to research.cafesecurity.com, and serves it nowhere else (no `workers.dev` or preview addresses). Pull requests are checked by the GitHub Actions build. Response headers, including the content security policy, are in `site/pages/_headers`.

**Author name.** By default the site credits Café Security Research only. To add a personal byline across every page, its footer and the search-engine data, set the build variable `SITE_AUTHOR` to the name as it should appear (title included), and optionally `SITE_AUTHOR_LINKS` to comma-separated profile URLs. In Cloudflare these go under the Worker's Settings → Build → Variables and secrets. Unset them to go back to brand only.

## Licence

Text and data: [CC BY 4.0](LICENSES/CC-BY-4.0.txt). Code, including the site's scripts, tests, Lean proofs and detection rules: [MIT](LICENSES/MIT.txt). See [LICENSE.md](LICENSE.md). Short quotations of reviewed source code remain under their own licences.

## Cite

See [CITATION.cff](CITATION.cff), or cite a study using the line in its README.

## About

Café Security Research researches and explains where AI and cybersecurity meet.
