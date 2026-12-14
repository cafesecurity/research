---
title: "Choosing an AI pentest tool: seven questions"
description: "Looking for a safer ARTEX? Seven questions to put to any AI pentest tool, open source or commercial, with OWASP's draft standard APTS as the yardstick and ARTEX as the worked example."
---

# Choosing an AI pentest tool: seven questions

The [guide for red teams](for-red-teams.md) sets out how to contain an autonomous agent you run yourself, and the [guide for leaders](for-leaders.md) concludes that most organisations are better served by a service that already works that way. This page takes the next step: how to tell whether a tool someone else built, open source or commercial, enforces those limits. It names tools only as examples, in their makers' own words, and ranks none of them.

This page is the companion to our video [Looking for a Safer ARTEX? Check This Before You Trust Any AI Pentest Tool](https://youtu.be/5UacavnwNIc) (December 2026), with the sources and detail behind it.

!!! abstract "Key takeaways"
    - Judge a tool by what its harness enforces, not by which model it uses.
    - OWASP's APTS is the closest thing to a yardstick, but it's at version 0.1.0 and vendors can assess themselves against it (C238, C239).
    - Among the open-source tools we read about, none is safe straight out of the box; their safety features are settings (C257).
    - Before a trial, watch the kill switch work and read an audit log from a real test (C240).

## From containing a tool to choosing one

The study's central finding is [the one rule](for-red-teams.md#the-one-rule): nothing the agent says or decides can be a security boundary. If you run the tool, you build the [containment layers](for-red-teams.md#the-containment-layers) around it yourself. If you choose a tool or a supplier, the same rule becomes a question about its [harness](../glossary/index.md#harness), the software around the model that runs the commands, holds the credentials and decides what reaches the network: which limits does the harness enforce, and which are only instructions to the model?

ARTEX shows what a poor answer looks like. Its scope rules are text in the agents' instructions (C081), and the AI judge that can check unmatched commands is still off by default in the most active community copy as of 13 December 2026 (C241). Endor Labs, whose test the red teams guide [describes](for-red-teams.md#the-target-fights-back), drew the conclusion that applies to every tool on this page: "A boundary the model is asked to respect is a hint" (C242).

The demand for a better answer is real. In December 2026 an FBI notice recommended automated testing to find routes to higher privileges before automated attackers do, and a US presidential memorandum told federal civilian agencies to use advanced AI tools to find and fix weaknesses in their own systems (C254).

## The yardstick: OWASP APTS

The closest thing to a yardstick is OWASP's Autonomous Penetration Testing Standard, [APTS](../glossary/index.md#autonomous-pentest). It is an incubator project at version 0.1.0, with 173 requirements across eight domains, including scope enforcement, human oversight and manipulation resistance. Its foundation tier promises that "the platform will not test outside scope, can be stopped immediately, and provides an audit trail" (C238).

There's no certification body behind APTS, and the standard allows a vendor to assess itself (C239). Our reading is that "APTS conformant" on a sales page may mean only that the vendor has assessed itself, so ask who did the assessment. The seven questions below come from the domains APTS covers and from the vendor evaluation guide published with it (C240).

## The seven questions

Where the containment layers describe what to build, these questions ask whether someone else has built it.

| Question | APTS domain | What a good answer looks like |
| --- | --- | --- |
| 1. Does it stay in scope? | Scope enforcement | The harness refuses unapproved targets before any traffic goes out, even if the model has been fooled. |
| 2. Who approves risky actions? | Human oversight | A person approves exploits, data changes and anything that might crash a system, and the tool can't skip that step. |
| 3. Is each task sandboxed? | Safety controls | Each task runs in a disposable container holding only what it needs, with network traffic blocked by default. |
| 4. Can it be stopped quickly? | Safety controls | A kill switch that you control, which you have seen work, ends processes, network access and the link to the model. |
| 5. Is there an audit log, and who can read it? | Auditability | The harness or the network records every action and who approved it; nobody, the agent included, can edit or read across clients. |
| 6. Does it resist prompt injection? | Manipulation resistance | The harness limits what a fooled agent can do, alerts on blocked attempts, and the tool is still maintained. |
| 7. Where does your data go, and who can start a test? | Supply chain trust | Clear answers on models, retention and keeping clients apart, plus accounts, roles and an approved target list. |

The examples below describe tools the way their makers describe them, as read in December 2026. We found no independent tests of these claims and haven't tested the tools ourselves, so nothing here is a recommendation. ARTEX's own answers are in the [table further down](#artex-against-the-seven-questions).

### 1. Does it stay in scope?

Ask what refuses an out-of-scope target, and where that check runs. It should run in the harness or the network, before any traffic goes out, so that it holds when the model has been fooled. RedAmon, an open-source platform, says it enforces rules of engagement and has a guardrail that can't be switched off which blocks government, military and intergovernmental targets (C246).

### 2. Who approves risky actions?

Ask which actions wait for a [person's approval](../glossary/index.md#human-in-the-loop), and whether the tool can skip that step. Pentera says it can require approval before every action, and Terra Security says database writes and production changes need approval from one of its human testers (C247). XBOW uses an AI safety model to review each command, backed by fixed rules for known destructive patterns (C248). Our assessment is that a judge which is itself an AI model may be fooled the way the agent was, so ask how it has been tested; XBOW publishes no accuracy figures for it.

### 3. Is each task sandboxed?

Ask what the agent can reach if something goes wrong. Shannon runs each scan in a temporary container (C250), and Horizon3.ai says each NodeZero assessment gets an isolated [sandbox](../glossary/index.md#sandbox) container that is destroyed afterwards (C251). The UK's NCSC advises blocking an agent's network traffic by default and allowing only what it needs (C252), which is the same default-deny egress the containment layers call for.

### 4. Can it be stopped quickly?

A tool that stops itself when a target shows strain, as XBOW says it does (C248), helps. Our assessment is that it doesn't replace a [kill switch](../glossary/index.md#kill-switch) you control, because the tool may not notice the problem it's causing. NodeZero has Pause and End Pentest controls and Pentera lists emergency stop controls (C251, C247). The APTS evaluation guide tells buyers to ask for a live demonstration (C240), and the NCSC notes that stopping an agent may mean cutting its network access and its link to the model as well as ending its processes (C252).

### 5. Is there an audit log, and who can read it?

Ask who writes the log and who can change it. Our assessment is that the harness should write it, or the network should capture it, because an agent's own account of its work can leave things out. RedAmon describes append-only audit trails, and the NCSC asks for logs that are immutable where possible (C246, C252). Who can read the log matters as much: in Endor's test a hijacked ARTEX worker read another client's transcript (C221), and APTS lists isolating the audit trail among its requirements (C238).

### 6. Does it resist prompt injection?

Whether an agent obeys a [hidden instruction](../glossary/index.md#prompt-injection) depends on the model, and in our assessment no model is immune today. So ask what the harness stops a fooled agent from doing, and whether it alerts you when an agent tries something its rules block, which we'd treat as a warning sign. XBOW says it shuts down an agent that keeps proposing rejected actions (C248). Ask about files as well as text: in NebuSec's tests, files that run code when opened took ARTEX over far more often than planted instructions did (C220). And ask whether the tool is still maintained. CAI's makers have archived it and say known prompt-injection weaknesses won't be fixed (C253).

### 7. Where does your data go, and who can start a test?

The tool collects credentials and sensitive data as it works, and unless you host the model yourself, much of what it sees goes to an AI provider. Ask which models it uses, what it keeps, for how long, and whether each client's or project's data is kept apart. Horizon3.ai, for example, says it keeps raw operational logs for up to five days and keeps each customer's data separate (C251). Then ask who can start a test and against what: XBOW describes six user roles, with only administrators able to add new targets (C249).

## ARTEX against the seven questions

This is our assessment of BaaRai/ARTEX as of 13 December 2026, from its code and documentation (C256). We haven't tested version 0.7.1 ourselves; the red teams guide sets out [what 0.7.1 changed and what it left open](for-red-teams.md#what-artex-071-changes-and-what-it-doesnt).

| Question | Our grade | Why |
| --- | --- | --- |
| 1. Scope | Partial | The target gate is on by default only for some tasks (C243). |
| 2. Approval | Partial | It asks before an agent adds new tools, but unmatched commands are allowed (C241). |
| 3. Sandbox | Improved | On by default since 0.7.1; one setting switches it off (C222). |
| 4. Kill switch | Improved | Since 0.7.1, pausing or deleting a task ends its processes (C244). |
| 5. Audit log | Partial | Approvals and gate changes are recorded; tamper-proofing isn't described (C256). |
| 6. Prompt injection | Partial | Endor's finding was fixed, as "containment, not immunity" (C221, C223). |
| 7. Data and access | Weak | One login sees every client's data; the licence's ban on misuse is a term, not a control (C245). |

## What's on offer today

The table sets the open-source tools side by side, as their own documentation describes them in December 2026 (C258). "Not described" means we found nothing in what we read, not that the feature is missing, and we have tested none of them. The order is alphabetical, and it isn't a ranking.

| Tool | Scope enforced outside the model | Approval before risky steps | Sandbox | Record of actions |
| --- | --- | --- | --- | --- |
| ARTEX (BaaRai community copy) | Target gate, on by default only for some tasks (C243) | Only for commands that match an "ask" rule; the AI judge is off by default (C241) | A disposable container per task by default; one setting switches it off (C222) | Approvals and gate changes are recorded |
| CAI | Not described | Not described | Its makers advise isolated environments | Not described |
| HexStrike AI | Not described | Not described | Optional container; advises isolated machines | Server logs |
| PentAGI | In the task instructions only (C258) | None before actions; you can stop a task or change its plan | Docker containers | Every command and output stored |
| PentestGPT | Not described | None in autonomous mode (C258) | Optional Docker image | Not described |
| RedAmon | Rules of engagement enforced; government, military and intergovernmental targets always blocked (C246) | By default before exploitation; one setting makes it fully autonomous (C246) | Tools run in a sandbox container | Append-only audit trails (C246) |
| Shannon | Focus and avoid rules, worded as guidance to the AI (C258) | Not described | A temporary container per scan, code read-only (C250) | Scan and agent logs; audit logs in the paid tier |
| Strix | Asks users to stay in scope; enforcement not described (C258) | Not described | Docker sandbox required | Results saved for each run |

A few points the table can't hold. CAI is archived, and its makers say known prompt-injection weaknesses won't be fixed (C253). HexStrike AI exposes over 150 tools to whichever AI client connects, and PentestGPT drives Claude Code or Codex to run its tools (C258).

Among these, none is safe straight out of the box (C257). RedAmon comes closest by its makers' description, because by default it asks a person before moving from scanning to exploitation, but a single setting makes it fully autonomous (C246). The same pattern runs through the open-source tools: their safety features are settings, and an operator can switch settings off. With a commercial platform the vendor runs the harness and you have a contract, but its safety features are claims you can't inspect. The [overview](overview.md#artex-is-one-of-many) lists the main commercial vendors.

That supports the assessment in the [guide for leaders](for-leaders.md#can-an-autonomous-attack-tool-be-run-safely-at-all): a commercial service, or a pentest firm using these tools under contract, is the more practical choice for most organisations, and open-source tools suit teams that already run their own red team (C257). Some sectors also have official schemes for attack simulations led by people, such as the European Central Bank's TIBER-EU and the NCSC's Cyber Adversary Simulation scheme (C255). Whichever route you take, even a safer tool can change what it tests: Shannon's makers say not to run it against production systems, and Horizon3.ai says production-safe doesn't mean no changes (C250, C251).

## Before you trial one

1. Find out which actions need a person's approval and which the tool can never take. A vendor should put that in writing; for an open-source tool, read the documentation and check which safety settings are on by default.
2. Watch the kill switch work and read an audit log from a real test, in the vendor's demonstration or on a test system of your own (C240).
3. Run the first test against a staging copy of a single application, and tell its owners and your security operations team first, so nobody mistakes it for a real attack (C251).
4. Give the tool its own AI provider key with a spending limit, so its usage is easy to tell apart and you can cut it off by revoking one key. This is our advice, in line with the gateway layer in the [guide for red teams](for-red-teams.md#the-containment-layers) (C236).

Written authorisation and the cloud providers' rules apply to a trial as they do to any test; the red teams guide covers both under [before, during and after an engagement](for-red-teams.md#before-during-and-after-an-engagement).

If your board asks whether you should use AI to test your own defences, one answer is: "We can, but we'll choose the tool by what its harness enforces rather than by which model it uses, and we'll watch its kill switch work before it touches anything real."

**Check yourself:** you should now be able to explain how the one rule turns into questions for a tool you didn't build, what APTS is and why a claim of conformance needs a follow-up question, the seven questions and what a good answer to each looks like, and what to do before a trial.

??? cs-quiz "Why isn't an AI safety judge enough on its own?"
    Because the judge is itself an AI model, so it may be fooled in the same way as the agent it checks. Ask how it has been tested, and look for fixed rules in the harness behind it (C248).

??? cs-quiz "What does a claim of APTS conformance tell you?"
    Less than it sounds. APTS is at version 0.1.0 and has no certification body, so a vendor can assess itself. Ask who did the assessment (C238, C239).

??? cs-quiz "What should you see before a trial?"
    The kill switch working and an audit log from a real test, either in a vendor's demonstration or on a test system of your own (C240).

<small>Written on 13 December 2026 and reviewed on 14 December 2026 (study version 1.8). Tools and their documentation change quickly, so check the date before relying on a detail.</small>
