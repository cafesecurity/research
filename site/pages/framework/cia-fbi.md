---
title: "CIA and FBI: questions for systems that read, decide and act"
description: "What the CIA triad protects, how an AI system can pass every CIA check and still leak data (EchoLeak, step by step), and Feed, Behaviour and Impact: three questions for any AI system, with controls for each and the three dials of Impact."
---

# CIA and FBI: questions for systems that read, decide and act

!!! abstract "Key takeaways"
    - CIA asks whether data stays private, correct and available. It still matters.
    - An AI system can pass every CIA check and still leak data, because an outsider's text steered it.
    - FBI asks what it reads (Feed), what it does (Behaviour) and how far the damage can spread (Impact).
    - Use both: CIA for the software, FBI for the text the model reads and acts on.

The usual way to judge a system's security is the CIA triad: confidentiality, integrity and availability. This page explains what it protects, shows how an AI system can pass it and still be turned against its owner, and sets out the three questions we add for any system that reads, decides and acts: Feed, Behaviour and Impact.

## What the CIA triad protects { #cia }

Confidentiality means only the right people can read the data. Integrity means nobody can change it without permission, and availability means the service is there when people need it ([source](sources.md#fips-199)). Most security controls serve one of the three: access control and encryption serve confidentiality, signatures and change control serve integrity, and backups and spare capacity serve availability.

None of that stops mattering when a system contains AI. An AI assistant still runs on servers, holds credentials and stores data, and all of it needs the usual protection. Some AI incidents are ordinary software failures from start to finish. In November 2026 an intruder could see requests to NEAR AI's confidential AI service through a flaw in the inference software that ran inside it ([source](sources.md#near-report)). That is a CIA problem, and the CIA controls (patching, isolation, monitoring) are the answer.

## When every check passes { #when-checks-pass }

Two cases show what the CIA triad leaves out.

In January 2024, after a system update, a customer got the delivery firm DPD's chatbot to swear and to write a poem about how bad the company was ([source](sources.md#register-dpd)). No data leaked, nothing was altered without permission and the service stayed up. By the CIA triad, nothing had gone wrong, yet the company switched the AI part of its chat off. What failed was the chatbot's behaviour, steered by what a customer typed.

The second case is harder, because data did leave.

### EchoLeak, step by step { #echoleak }

In 2025, researchers at Aim Security found that one email could make Microsoft 365 Copilot send a company's data to an outside server, with nobody clicking anything. Step through it and watch the two columns.

<!--fw:echoleak-->

The CIA triad names what was lost, which was confidentiality. Its usual checks did not catch the attack, because every access was one the person was allowed, nothing was altered and the service stayed up. The weakness was that an outsider's text, read as part of the job, could change what the assistant did. That is our reading of the case, and it is what Feed, Behaviour and Impact ask about.

??? note "For the curious: can't the CIA triad be stretched to cover this?"
    It can. A specialist could say the attacker's email broke the integrity of the assistant's instructions, and that the result was a loss of confidentiality. Both statements are true. What the triad does not do is say where to look. Its usual controls check who may read or change stored data, and none of them was broken here. The underlying difficulty is that a language model takes its instructions and its data through the same channel, so content it was only meant to read can act as a command. Feed, Behaviour and Impact name the three places where that can be limited. We treat them as questions that sit beside CIA and replace nothing in it.

## Feed, Behaviour, Impact { #fbi }

We introduced these three questions in our video [Why the CIA Triad Fails AI Security](https://youtu.be/kyFyf-6hko4) ([source](sources.md#cia-fbi-video)). They apply to any AI system that reads, decides and acts.

<!--fw:flow-->

**Feed** is what the system reads: emails, web pages, documents, tickets, tool descriptions and tool results. The question is who outside your organisation can write any of it. An outsider never talks to your model directly; their words reach it through what it reads.

**Behaviour** is what it does with what it reads: which tools it calls, with which arguments, and what it tells people. A model can be talked round, so the rules that count are the ones enforced outside it (see [guardrails](../glossary/index.md#guardrails)).

**Impact** is how far the damage can spread if Feed and Behaviour both go wrong: how many systems the AI can reach (breadth), how much power it has in each (depth) and for how long (time). Your accounts and settings decide these, not the model, which in our view makes Impact the letter you control most directly.

### The three dials of Impact { #impact }

Turn each dial and watch the blast radius, the area that damage could reach, grow or shrink. The circle is our illustration, not a measurement: its area follows breadth times depth times time.

<!--fw:dials-->

### What to do for each letter { #controls }

For each letter there is something to do before anything goes wrong, something to watch for, and something to do when it happens. The headings come from our video [How Attackers Trick AI Into Giving Away Secrets (and The Fix)](https://youtu.be/czC20LJRUOo); the examples under them are our own.

<!--fw:fbi-matrix-->

### Two tests for the whole agent { #composition }

FBI looks at one system at a time. Two published tests look across everything one agent holds at once, and both work well alongside it.

- **The lethal trifecta,** from Simon Willison: private data, untrusted content and a way to send data out. An agent with all three can be made to give the data away by whoever controls the content ([source](sources.md#willison-trifecta)).
- **The Agents Rule of Two,** from Meta: in one session, an agent should have at most two of untrusted input, access to sensitive systems or private data, and the ability to change things or communicate outside. If a task needs all three, a person approves, or another reliable check does ([source](sources.md#meta-rule-of-two)).

The trifecta is the better test for data theft. The Rule of Two also catches agents that change or destroy things, such as Replit's coding agent that deleted a production database, which needed no attacker at all ([source](sources.md#mcp-model)).

## CIA and FBI side by side { #side-by-side }

Treat every AI system two ways at once: as software that can have ordinary bugs, and as text that the model reads and may obey ([source](sources.md#mcp-model)).

| | CIA | FBI |
| --- | --- | --- |
| Treat the system as | Software | Text the model reads and acts on |
| Typical threats | Unpatched flaws, missing authentication, leaked credentials, malicious packages | Instructions hidden in what it reads, poisoned tool descriptions, an agent doing more than its job |
| Typical controls | Patching, authentication, encryption, pinned and verified packages, backups | Treating what it reads as data, rules enforced outside the model, limits on what one agent holds, a person approving consequential actions |
| The question | Is the data private, correct and available? | What does it read, what can it do, and how far can the damage spread? |

### What FBI does not cover { #limits }

FBI describes a system in use. It says little about how a model was made, so poisoned training data and stolen models need other tools, such as MITRE ATLAS ([source](sources.md#mitre-atlas)). It is also our own model: we have tested it on the cases in this guide, and nobody has validated it independently.

### Which lens for which case { #which-lens }

| Case | Lens | Why |
| --- | --- | --- |
| NEAR AI, November 2026 | CIA | A flaw in the inference software let an intruder see requests. Nothing turned on what the model read or did ([source](sources.md#near-report)). |
| Prompts leaked by AI inference providers, November 2026 | CIA | The question is the confidentiality of prompts that suppliers hold: which suppliers hold yours, and what they keep ([source](sources.md#bleeping-openrouter)). |
| Meta's Muse, September to November 2026 | FBI | Device permissions gave the agent another app's messages to read (Feed), reaching far beyond what its users had connected (Impact) ([source](sources.md#tnw-muse)). |
| EchoLeak, 2025 | Both | Confidentiality was lost, and the route was through Feed, Behaviour and Impact. |

## What this means for you { #for-you }

!!! tip "Boards and chief executives"
    Ask which of your AI systems read content from outside the organisation, and what each one can do without a person approving. If the answer includes sending, paying or deleting, ask for the Impact dials to be turned down before launch.

!!! tip "Security teams"
    Keep the CIA controls, and add the FBI questions to every AI threat model: who can write each Feed, which actions need approval, and the breadth, depth and time of every credential the agent holds.

!!! tip "People who build AI systems"
    Enforce rules outside the model, log every tool call, give each agent its own narrowly scoped, short-lived credentials, and test with hostile content in every Feed. Our [MCP security guide](../mcp/index.md) works through this for one kind of system.

!!! tip "Everyone else"
    Check what your AI assistant can read. On a phone, notification access lets an app read other apps' messages; on a computer, accessibility permissions can do the same. Reuters' tests of Meta's Muse showed both routes in use ([source](sources.md#neoteo-muse)).

## Check yourself

You should now be able to say what each letter of CIA and FBI asks, explain why EchoLeak passed the usual CIA checks, and name one control for each FBI letter.

**Previous:** [1. The AI risk map](map.md) · **Next:** [3. Where things stand](now.md)
