#!/usr/bin/env python3
"""Check the developer pages' data (site/data/pqc_dev.json) and what is generated from it.

Fails, listing every problem, if the data is malformed or cites an unknown source, if an
example file is missing, if the AGENTS.md block in the repository is not what the data
generates, or if the block names a library that the tables do not list as meeting the test.
With --fresh it also fails once the facts are more than 45 days old (the weekly check).

Usage:  python3 scripts/check_pqc_dev.py [--fresh] [--write]
        --write regenerates site/data/pqc-dev/AGENTS.md from the data.

Licence: MIT. Café Security Research.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pqc_dev_site  # noqa: E402


def main(argv):
    data, problems = pqc_dev_site.load()
    block = pqc_dev_site.agents_md(data)
    if "--write" in argv:
        with open(pqc_dev_site.AGENTS_FILE, "w", encoding="utf-8") as f:
            f.write(block)
    try:
        with open(pqc_dev_site.AGENTS_FILE, encoding="utf-8") as f:
            current = f.read()
    except FileNotFoundError:
        current = None
    if current != block:
        problems.append("site/data/pqc-dev/AGENTS.md is out of date: run scripts/check_pqc_dev.py --write")

    # The block may only allow a language that has a library meeting the test, and must not
    # name one we list with a limit or leave out.
    tier1 = {lang["name"].split(" (")[0].lower(): [lib for lib in lang["libraries"] if lib["tier"] == 1]
             for lang in data["languages"]}
    for entry in data["agents"]["allowed"]:
        key = next((k for k in tier1 if entry["lang"].lower().startswith(k.split(" and ")[0])), None)
        if key is None or not tier1[key]:
            problems.append(f"agents.allowed: '{entry['lang']}' has no library that meets the test")
    banned = [lib["name"] for lang in data["languages"] for lib in lang["libraries"] if lib["tier"] != 1]
    banned += [i["name"] for i in data.get("left_out", [])]
    for entry in data["agents"]["allowed"]:
        for name in banned:
            if name.lower() in entry["use"].lower():
                problems.append(f"agents.allowed: '{entry['lang']}' names {name}, which does not meet the test")
    if "http" in block.replace("research.cafesecurity.com/pqc/developers/agents/", ""):
        problems.append("the AGENTS.md block must not contain a link: it is meant to be self-contained")

    if "--fresh" in argv and pqc_dev_site.stale(data):
        problems.append(f"pqc_dev.json was last checked on {data['checked']}, more than "
                        f"{pqc_dev_site.MAX_AGE_DAYS} days ago: recheck the libraries and update 'checked'")
    for p in problems:
        print("check_pqc_dev.py:", p, file=sys.stderr)
    if not problems:
        print(f"check_pqc_dev.py: ok ({sum(len(l['libraries']) for l in data['languages'])} libraries, "
              f"{sum(1 for r in data['recipes'] for t in r['tabs'] if 'file' in t)} examples, checked {data['checked']})")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
