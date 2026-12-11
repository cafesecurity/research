---
title: "Post-quantum rules for coding agents: an AGENTS.md block, agent traps and prompts"
description: "How to keep a coding agent on the right post-quantum libraries and algorithms: a block of rules to paste into AGENTS.md or CLAUDE.md, where to put it, the mistakes agents make with ML-KEM and ML-DSA code, prompts to start from, and the checks that should sit behind the agent."
---

# Coding agents

If a coding agent such as Claude Code, Codex, Copilot or Cursor writes code in your repository, it works from what its model learned in training and from the instructions you give it. Post-quantum code is a hard case for the first of those. The standards were published in August 2024{src:fips-203}, library support arrived between 2025 and late 2026, as the [libraries page](libraries.md) shows, and a model can only know what was written before it was trained. This page gives you rules to hand the agent and the checks to keep behind it.

!!! abstract "Key takeaways"
    - Put the rules in the repository, in AGENTS.md, where every agent and every colleague reads the same text.
    - Name the allowed libraries exactly. Models invent package names, and an invented name can be registered by an attacker.
    - Tell the agent what it must not "fix": ML-KEM's silent rejection of bad ciphertexts, and test vectors that fail.
    - Rules steer an agent; they do not bind it. Keep a person's review and an automated check behind anything that touches cryptography.

## The block { #the-block }

Paste this into the AGENTS.md at the root of your repository, then edit the list of libraries down to the languages you use and add the paths that hold your cryptographic code. It is generated from the same data as our [library tables](libraries.md), which were checked on <!--pqcdev:checked-->, and a test keeps the two in step.

<!--pqcdev:agents-block-->

[The block as a file in the repository](https://github.com/cafesecurity/research/blob/main/site/data/pqc-dev/AGENTS.md).

Two things about the block are deliberate. It is self-contained: it does not tell the agent to fetch rules from this site or any other. Instructions loaded from a web page at run time would let whoever controls that page direct your agent, so copy the text, review it and commit it like any other code. And it is dated, because the list of libraries will change. Review it when you update your dependencies.

## Where to put it { #where }

**AGENTS.md** is a plain Markdown file of instructions for coding agents, read by many of the current tools and now looked after by the Agentic AI Foundation under the Linux Foundation{src:dev-agents-md}. An agent reads the nearest AGENTS.md in the directory tree, and the closest one takes precedence{src:dev-agents-md}. That gives you two sensible places for the block: the root file, if cryptography is spread through the code, or an AGENTS.md inside the directory that holds your cryptographic code, so that the rules load when an agent works there and stay out of the way elsewhere.

**Claude Code** reads AGENTS.md when a project has no CLAUDE.md. If your project has a CLAUDE.md, import the shared file from it so that you keep one copy{src:dev-claude-agents}:

```markdown title="CLAUDE.md"
@AGENTS.md
```

Other tools have their own files and settings, and they change often. Check your tool's documentation for which file it reads, and test it: ask the agent which post-quantum library it would use in this repository and see whether the answer comes from your block.

## Traps that agents add { #agent-traps }

These come on top of the [traps for any developer](traps.md). The first is measured; the rest are our assessment of how the general failure modes of coding agents apply to this subject, and we mark them as such.

### Invented package names { #invented-packages }

Models name packages that do not exist. A study of 576,000 code samples from 16 models found that at least 5.2% of the packages named by commercial models, and 21.7% of those named by open-source models, were invented{src:dev-package-hallucination}. An attacker who registers a commonly invented name receives every install that follows. Post-quantum cryptography invites this, because plausible names are easy to guess and the real support often sits in a standard library with no package to install. The block lists exact names for that reason. Pin versions with hashes, and have a person approve any new dependency.

### Out-of-date names and interfaces { #stale-knowledge }

Our assessment: an agent working from older material will reach for Kyber and Dilithium, for research libraries, and for interfaces that have since changed. We met a small case of the last while building these pages, when an AI-written summary of Go's documentation gave the wrong release for `crypto/mldsa`; running the code settled it. The remedy is the same for an agent as for a person. State the algorithm names and minimum versions in the block, and make the agent run what it writes.

### "Fixing" what is not broken { #false-fixes }

Our assessment: ML-KEM's [silent handling of a bad ciphertext](traps.md#decapsulation-never-fails) looks like a missing error check, and a helpful agent may add one, or add a comparison that leaks timing. Hedged signatures differ on every run, which looks like a flaky test, and the tidy "fix" is deterministic signing. The block tells the agent to leave both alone.

### Making the test pass { #passing-tests }

Our assessment: an agent asked to get a build green may change an expected value, skip a test or loosen a comparison. In cryptographic code a failing known-answer test means the implementation is wrong. The block forbids editing vectors, and your review should treat any change to a test's expected bytes as a red flag.

### Secrets in the conversation { #secrets }

Whatever the agent reads can end up in a prompt, a log or a transcript. Keep real keys out of the repository and out of reach of the agent's tools, and have tests generate their own.

## Prompts to start from { #prompts }

These are starting points to adapt. Each asks for a plan or a report before any change.

```text title="Find what needs to move"
List every place in this repository that generates, stores or uses an RSA, Diffie-Hellman
or elliptic-curve key, or configures TLS. For each, give the file and line, the algorithm,
what it protects, and whether data it protects must stay secret for more than five years.
Do not change any code. Write the result as a table in docs/crypto-inventory.md.
```

```text title="Check the TLS configuration"
Following the rules in AGENTS.md, find every place where this service makes or accepts a
TLS connection. For each, say which library and version handles TLS, and whether it will
offer the X25519MLKEM768 group by default. Propose, but do not make, the smallest change
that would log the negotiated group for each connection.
```

```text title="Review a change"
Review this diff against the post-quantum rules in AGENTS.md. Report: any algorithm or
library not on the allowed list; any shared secret used without a key derivation function;
any change to a test's expected values; any fixed-size buffer or column that will hold a
post-quantum key or signature; any private key or secret in the diff. Quote the lines.
```

## Checks behind the agent { #checks }

An instruction file is advice to the agent. The controls that hold are the ones the agent cannot talk its way past.

- **Review by a person.** Require an owner's approval for the paths that hold cryptographic code, for example with a CODEOWNERS file, and for lockfile changes.
- **A build check for banned names.** A short search of the diff for `kyber`, `dilithium`, `sphincs` and `liboqs` in imports and dependency files catches the commonest slip. Make it a failing check, not a warning.
- **Tests the agent did not write.** Keep known-answer and interoperability tests whose expected values come from the standards or from a second implementation, and protect those files.
- **Pinned dependencies.** Exact versions with hashes, so that a new package cannot arrive without a visible change.

## For tools: the library list as data { #data }

The library facts on these pages are published as [libraries.json](libraries.json), with the date they were checked. It is meant for your own tooling, such as a script that compares your dependencies with the list. We do not suggest pointing an agent at it at run time, for the reason given under [the block](#the-block).

**Check yourself:** you should now be able to say where an agent in your repository gets its instructions, why the block names exact packages, which two behaviours of post-quantum code an agent is likely to mistake for bugs, and what stops a wrong change if the agent ignores the rules.

Previous: [Traps](traps.md). Next: [Where things stand](../status.md).
