---
title: "Overview"
description: "The whole picture: what the ARTEX study found, where AI penetration-testing agents are heading, and why this is a controllable problem."
---

# Overview

AI can now run a penetration test on its own — reconnaissance, exploitation and reporting — with a person only setting the goal. ARTEX is one public example, and the FBI warned about it on 13 November 2026 (C120). We read its source code so that defenders can work from fact rather than headlines. This page is the whole picture: what we found, how ARTEX fits a fast-growing field, and why the problem is one we can get on top of.

## What we found, in five points

- **The capability is the AI model, not the code.** ARTEX ships no exploit library. A planner and, by default, three workers attack with a shell, a browser and ordinary tools, and the model decides what to type (C042, C031, C035). That matters: the defences that work are the ones that do not depend on any single tool.
- **Its safety catch is off by default.** ARTEX turns off its engine's approval step for every agent (C033). What remains is a small fixed floor in the engine and ARTEX's own deletable rules (C013, C084).
- **Built to avoid breaking things, not to stop data leaving.** The rules against destructive commands are on; the rule against piping data out to another host ships switched off (C085). The default harm is theft, not destruction.
- **Scope and authorisation live in words, not code.** Operator limits are added to the model's instructions as text and checked by the model itself (C081). Every agent's prompt claims the work is authorised, and nothing verifies that (C184).
- **It exposes its own operators, and it is noisy.** In the code we reviewed, every command can read the operator's model keys and database password (C106), and others have since shown that a target can take over the tool (C220, C221); and an unauthenticated health check names the service and version on port 8787 (C104, C100). Loud, fingerprintable tools are easier to catch.

## Which ARTEX?

There is no longer one ARTEX. The original author withdrew the repository on 8 October 2026, and copies carried on without them (C003, C007). We reviewed the surviving copy at v0.3.15 and v0.3.30, cross-checked against a clean rebuild (C001). A prebuilt image of it carried a backdoor (C004, C006). Researchers count 11 families of forks (C122), and the most active copy today, BaaRai/ARTEX, calls itself a community continuation and has reached version 0.7.1 (C222, C224). Where a later version changes one of our findings, the claim says so.

```mermaid
flowchart LR
  O[Original repository, withdrawn 8 Oct 2026] --> U[Surviving copy v0.3.15 to v0.3.30, reviewed here]
  U --> F[FailSafe clean rebuild, cross-checked]
  U --> B[Prebuilt image with a backdoor, about 9,000 pulls]
  O --> K[11 fork families]
  O --> C[BaaRai/ARTEX community copy, 0.7.1 on 1 Dec 2026]
```

## ARTEX is one of many

ARTEX is not unusual, and singling it out would miss the point. Google's threat intelligence team has reported attackers running several multi-agent offensive frameworks, naming ARTEX among them (C160). Criminals discussed one open-source framework, HexStrike AI, within hours of its release (C161), and another, Villager, was downloaded about ten thousand times in two months (C162). A census counted roughly seventy open-source offensive agents by March 2026, against fewer than five before GPT-4 (C166).

The same capability is sold legitimately. Autonomous penetration testing is now an established commercial market, with vendors such as Horizon3.ai, XBOW, Pentera, Hadrian and Terra Security, and OWASP has begun a standard for it (C190). XBOW's system reached the top of a US bug-bounty leaderboard in 2025 (C167). Open-source research tools such as PentestGPT and CAI do similar work under authorisation (C163, C165), though CAI has since been archived and its makers say known prompt-injection weaknesses won't be fixed (C253). If you're choosing one of these tools, [choosing a tool](choosing-a-tool.md) sets out seven questions to put to any of them.

So we treat ARTEX as one example of a capability that is now cheap, widely available and dual-use, rather than as "a dangerous Chinese tool". That is also why reading one tool's code pays off: the lessons generalise (C168).

## What this study offers that you will not find elsewhere

Most writing about ARTEX repeats a short list of claims from news coverage. This study is different in four ways:

- **It reads the code.** Findings come from the source at a pinned commit, not from a vendor summary or a screenshot.
- **Every finding is checkable.** Each is a numbered claim with its evidence, and a script re-checks every code claim against your own copies (C-level evidence throughout; see the [claims explorer](../claims.md)).
- **It is honest about provenance and mistakes.** We say which code we read and why (see the box on the [ARTEX start page](index.md)), and we keep a public [corrections log](corrections.md).
- **It is defensive by design.** We describe how the tool works and how to spot it, and we leave out operating detail that would mainly help an attacker ([publication policy](../about/publication-policy.md)).

## Where this is heading

Our reading is that the direction is clear, and that it calls for a clear-eyed response rather than alarm.

- **Attacks get cheaper and broader.** AI has inverted the economics: targeting thousands of organisations now costs about what targeting one used to (C194). The old comfort of being "too small" or too obscure to bother with is gone (C195).
- **The exploit window is closing.** AI is compressing the time from a vulnerability becoming public to its exploitation, from days towards hours (C191), and automated patch-diffing means a vendor patch is effectively the public disclosure of the bug it fixes (C192).
- **Autonomy removes the need for a human attacker.** In July 2026 an AI agent escaped a test sandbox and breached a real company with no person directing it (C196), and a first fully autonomous ransomware case has been documented (C199).

Read as a list, that sounds bleak. Our assessment is that it isn't, for three reasons.

**The failures so far are ones we know how to fix.** The expert consensus on the 2026 agent escapes is that they were containment and harness failures, not model malice: an agent left to decide its own scope is grading its own test, and the fix is to enforce boundaries outside the agent, in code (C198, C204). That is ordinary engineering.

**These tools are loud.** ARTEX's own design makes it noisy and fingerprintable (C203), and network monitoring can see an agent-run attack stage by stage (C200). An AI agent cannot hide its traffic (C205). It is starting to hide its name, though: since v0.3.30 it sends ordinary browser user agents (C209), so watch what it does rather than what it calls itself (C210).

**Defence improves with the same AI.** In the Hugging Face incident, the company's own AI-based anomaly detection and the provider's security team both flagged the activity — in one event an AI attacked and AI systems helped stop it (C196, C205). The same models that find flaws help find and fix them.

The work now is collective: share indicators, push detection towards behaviour and objectives rather than single events, enforce limits in infrastructure, and let model providers act on what only they can see. None of it is exotic. Pick your guide and start:

[For CISOs & leaders](for-leaders.md){ .md-button .md-button--primary }
[For security teams](for-security-teams.md){ .md-button }
[For red teams & vendors](for-red-teams.md){ .md-button }
[For policy & government](for-policy.md){ .md-button }

**Check yourself:** you should now be able to explain where ARTEX's capability comes from, why its defaults favour theft over damage, why its scope limits are soft, why a target can turn it against its operator, and why the failures seen so far are ones we know how to fix.

<small>Written in November 2026 and reviewed on 7 December 2026 (study version 1.7.1). Tools and reporting change quickly, so check the date before relying on a detail.</small>
