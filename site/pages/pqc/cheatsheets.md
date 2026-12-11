---
title: "Post-quantum cryptography cheat sheet"
hide:
  - toc
description: "One A4 sheet, two sides: what a quantum computer breaks, the new algorithms with their old names and nicknames, threat status, deadlines, eight steps, vendor questions, sizes, settings, protocol status and pitfalls. Every line is sourced."
---

# Cheat sheet

One sheet of paper, two sides: the essentials for everyone, and a reference for engineers. On this page every line links to its sources; the dated parts are reviewed every month (last reviewed <!--pqc:reviewed-->).

[Download the PDF: A4, two sides](pqc-cheat-sheet.pdf){ .md-button .md-button--primary download="pqc-cheat-sheet.pdf" }

## Side 1: the essentials { #side-1 }

<!--pqc:sheet-front-->

## Side 2: the engineer's reference { #side-2 }

<!--pqc:sheet-back-->

## The longer versions { #longer }

A cheat sheet leaves things out. The fuller explanations, with their caveats, are on the guide's other pages:

- [The four jobs cryptography does](how-it-works.md#the-four-jobs), where each one is used, and [why symmetric cryptography stays](how-it-works.md#what-stays-safe-grover-and-aes), with every algorithm that stays and every one to retire.
- [Nicknames, and why they fit](inside.md#nicknames), for all nine algorithms.
- [Which signature to use](from-classical.md#which-signature), with sizes, speed and drawbacks side by side.
- [Where the protocols stand](status.md#protocols), in full, with what it means for passkeys and signed Git history.
- [Every deadline with its source](status.md#deadlines), and how binding each one is.
- [The full jargon decoder](how-it-works.md#words-you-will-meet).
- [For developers](developers/index.md): the library for each language with the evidence for it, tested code, every trap, and [demos and a benchmark](developers/lab.md) that run in your browser.

<small>The sheet is made from [one data file](repo:site/data/pqc_cheatsheet.json) with [this script](repo:scripts/pqc_cheatsheet.py), so this page and the PDF always say the same thing. Text CC BY 4.0: copy it, print it, hand it out.</small>
