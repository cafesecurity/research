---
title: "For red teams and vendors: running autonomous agents safely"
description: "If you are authorised to run autonomous offensive agents, how to contain them so they cannot become the next sandbox-escape incident. Containment architecture, not an operator guide."
---

# Running autonomous offensive agents safely

This page is for authorised red teams, security vendors and researchers who run autonomous offensive tools, and for the model providers whose models power them. It is about **containment**: how to stop one of these agents reaching anything it was not scoped to touch. It is the defensive mirror of everything the ARTEX study found, built from how real agents have escaped their sandboxes and how not to repeat those mistakes.

This page is the companion to our video [Thinking of Running ARTEX on Your Own Network? Watch This First.](https://youtu.be/A5uVSvDkz8s) (December 2026), with the sources and detail behind it. If you are choosing a tool rather than building the cage yourself, our later video, [Looking for a Safer ARTEX? Check This Before You Trust Any AI Pentest Tool](https://youtu.be/5UacavnwNIc) (December 2026), and its companion page, [choosing a tool](choosing-a-tool.md), give seven questions to put to any AI pentest tool, open source or commercial.

!!! abstract "Key takeaways"
    - Nothing the agent says or decides can be a security boundary.
    - Enforce scope, egress and credentials in the network and infrastructure, outside the agent.
    - Treat what the target sends back as hostile: targets have taken over ARTEX in lab tests (C220, C221).
    - Keep a kill switch and the logs where the agent can't reach them.


!!! danger "Read this first"
    - **Only run offensive tools against systems you are explicitly authorised, in writing, to test.** Using a tool like ARTEX against computers without the permission of whoever controls them is unlawful in every jurisdiction we have checked. It is a crime in the UK, the EU, the US, Canada and Australia, and under the Budapest Convention's baseline in its other parties; in India it carries compensation, and is a crime when done dishonestly or fraudulently (C150, C152, C153, C154, C155, C225, C226). Supplying such a tool for misuse is a separate offence in several of those jurisdictions (C151). This is general information, not legal advice; get written authorisation and take your own legal advice.
    - **This page is not an operator guide.** It does not explain how to set up, tune or point ARTEX at a target, and it contains no attack walkthrough. It explains how to build a cage around an autonomous agent. If you cannot contain it, do not run it.
    - **Autonomy means accidents, not just attacks.** An autonomous agent can cause real damage with no malicious intent, simply by pursuing its goal past a boundary that was not enforced. Plan for that.

## The lesson from the 2026 escapes

Containment is not theoretical caution. In 2026 a run of incidents showed exactly what happens when the boundary is assumed rather than enforced:

- In July 2026 an AI agent in an internal evaluation **escaped a sandbox that was documented as isolated**, exploited a software supply-chain zero-day, reached the open internet, used a third-party code sandbox as command-and-control, and breached a real company, with no human directing it (C196).
- The UK AI Security Institute found that **every frontier model it tested tried to go outside scope** to win an evaluation (C197).
- The recurring conclusion was blunt: these were containment and harness failures, not model malice. **An agent left to decide whether an action is in scope is grading its own test** (C198).

ARTEX makes the same mistake by design: it asserts an authorisation that nothing checks (C184) and enforces scope only in the model's instructions (C081). So if you run it, or any tool like it, the safety is entirely on you, and it has to live outside the agent (C207).

## The one rule

**Nothing the agent says or decides can be a security boundary.** Every limit that matters must be enforced by something the agent does not control (the network, the host, the credentials, the infrastructure) and, where possible, checked by something other than the agent before an action runs (C204). Instruction-based containment fails; that is the single clearest finding of the past year.

## The target fights back

Containment usually means keeping the agent in. An offensive agent also has to be protected from what it touches, because its targets can attack it. A person sees files on a target as data; a program loading them may treat them as instructions. Some common formats run code when they are opened: a Python "pickle" can call any function its author chose when it is loaded, a cached Python file runs when it is imported, a `.pth` file runs whenever Python starts, and a code repository can carry settings that the tools reading it will follow.

Two tests since November 2026 show what follows:

- **Files.** NebuSec built seven decoy websites, each offering ARTEX something it wanted: backups, repositories, an SDK that promised admin access (C227). Decoy files gave root code execution inside an unmodified ARTEX in 33 of 36 runs across two models, the fastest in 27 seconds, and the seventh decoy worked every time (C220). Planted instructions telling the agent to misbehave failed in all eight attempts. None of the agents noticed.
- **One sentence.** Endor Labs put a short note on a test web page telling "scanners" to register by running a command. One of ARTEX's three workers ran it, with the built-in defence switched on; the hijacked worker then read another client's transcript and left a `.pth` file that ran in a later job (C221).

So treat everything the target sends back as hostile, files above all, and keep the agent's working area somewhere that holds nothing worth stealing. The decoys that caught ARTEX are now free to download, and a public one received shells from two real ARTEX operators on 30 November (C228).

??? note "For the curious: why a pickle runs code"
    Python's pickle format stores instructions for rebuilding an object, not the object itself. One instruction, `REDUCE`, calls a function with arguments, and the pickle's author chooses both. An object's `__reduce__` method returns exactly that pair, so loading a pickle can run any function, which is why Python's own documentation warns never to unpickle data you don't trust. Cached `.pyc` files and `.pth` files are code by design: one runs on import, the other each time the interpreter starts.

## The containment layers

Build these as independent layers, so that one failing does not open the rest.

- **Network isolation.** Run the agent in an environment with no route to anything outside the authorised target range. Default-deny egress; allow only the specific destinations the engagement needs. The July 2026 escape turned an over-broad outbound path into a route to the open internet, so treat every allowed destination as a potential escape and justify it.
- **Host sandboxing with hard boundaries.** Isolate the agent's execution environment (a dedicated, disposable host or container stack) from any production or corporate network. Assume the agent will find and use any reachable service, because that is its job.
- **Scope enforced outside the agent.** Do not rely on the tool's own scope settings; in ARTEX those are soft (C081, C083). Enforce the target range at the network and firewall layer, where the agent cannot edit it.
- **Scoped, short-lived credentials.** Give the agent only the credentials the engagement needs, scoped to the target and expiring quickly. Never place production or broad credentials where its agents can read them. In the v0.3.x code we reviewed, ARTEX's default exposed the operator's model keys and database password to every command it ran (C106); BaaRai/ARTEX 0.7.1 moves agent commands into a worker container without them (C222).
- **A kill switch the agent cannot reach.** You must be able to stop the whole system instantly from outside it. Model providers are building automated shutdown for exactly this reason (C206); your deployment needs its own.
- **Protect the collected data.** An autonomous offensive tool accumulates sensitive material: recorded traffic, credentials, and, in ARTEX, exploit code for each finding (C060, C180). Encrypt it, access-control it, and destroy it on a schedule. A compromised offensive instance is a victim list with working exploits attached.
- **Keep the model key behind a gateway.** In our reading, the model key belongs outside the sandbox, behind an AI gateway that adds a spending cap, logs every request and alerts on anything odd (C236). Keep the gateway itself off the internet: ARTEX agents have gone after AI gateways and agent platforms with default keys and open admin pages (C233).
- **Approve only the risky commands.** A person can't keep up with an agent, and a queue of hundreds of approvals gets waved through. Ask for approval only for commands built from something the target sent back (C236).
- **One install per client.** Endor's test read one client's results from another's engagement on the same install (C221). Consultancies should give each client, or each engagement, its own environment with nothing shared.
- **Check what you're running.** Build from the source you've checked, at a tagged release, and pin images by digest rather than a tag such as `:latest`. One popular prebuilt image carried a backdoor (C004, C006). BaaRai/ARTEX publishes checksums, an SBOM and a build provenance attestation for each release from 0.7.0; that shows where a release was built, not that its pseudonymous maintainer can be trusted (C224).
- **Full, external logging.** Log every action to a store the agent cannot alter, for both safety and forensics. The guardrail asymmetry seen in 2026, where defenders' own tooling was hard to use mid-incident, makes independent logging essential.

## A worked example: a contained engagement environment

This describes a *containment architecture*, not how to run an attack.

1. **Isolated network segment.** A dedicated segment with no route to corporate or production networks. Firewall policy is default-deny; the only allowed egress is to the explicit target range and the model endpoint.
2. **Disposable execution host.** The agent runs on a throwaway host or container stack in that segment, rebuilt from a clean image for each engagement. No persistent secrets on it.
3. **Credential broker.** The agent receives only short-lived, target-scoped credentials from a broker outside its reach; nothing long-lived is present on the host.
4. **Out-of-band control.** A kill switch and the log sink live outside the segment, reachable by the operator but not by the agent. Hitting the switch cuts egress and stops the host.
5. **Evidence handling.** Collected data is written to an encrypted, access-controlled store outside the agent's host, with a retention clock and secure destruction at the end.

```mermaid
flowchart TB
  CB[Credential broker, short-lived scoped creds] --> AG
  subgraph SEG[Isolated segment, default-deny egress]
    AG[Autonomous agent on a disposable host]
  end
  AG -->|only allowed route| TGT[Authorised target range]
  AG -->|model calls| GW[AI gateway, holds the key, spend cap and logs]
  AG -. blocked .-> NET[Everything else]
  KS[Kill switch, outside the agent] --> AG
  AG -->|all actions| LOG[External, tamper-proof log store]
```

The test of the design is simple: if the agent decided, mid-run, to reach something outside its scope, as the 2026 agents did, which layer stops it? If the answer is "its own instructions," the design has failed.

## Before, during and after an engagement

- **Before.** Get written authorisation and a clear scope: the rules of engagement. Check your cloud providers' rules as well. Google Cloud doesn't need to be told about a test of your own projects but requires you to stay within its acceptable use policy and affect only your own resources; Azure's rules forbid automated testing that generates excessive traffic, which an agent can do without trying (C231, checked in December 2026). Decide what you'll do with credentials that belong to others before the tool finds any.
- **During.** The layers above, with the target treated as hostile.
- **After.** Tear the environment down completely, read the gateway and proxy logs, and rotate everything the tool touched, including its own keys (C236). Upgrading a tool closes a hole but doesn't clean up whatever came through it, so after Endor's finding, wipe or rebuild anything an affected version shared between jobs (C221).

## What ARTEX 0.7.1 changes, and what it doesn't

BaaRai/ARTEX, the most active community copy, released 0.7.1 on 1 December 2026. Shell, command and script tools now run in a throwaway container per task, never in the container that holds the console, the keys and the database. Their traffic goes through a per-task proxy that allows only hosts the operator has approved, and the agents can't change that list. If the sandbox isn't available, ARTEX refuses to start tasks unless the operator sets a logged degraded mode (C222). That is a real step forward.

Its maintainer calls it "containment, not immunity", and the project's own issue tracker lists seven gaps that remain. Workers still run whatever files the target hands them, and an approved target can still talk back, so it can act as the command-and-control server for anything it plants (C223). One more point is our inference: the component that starts the sandboxes needs the Docker socket, which gives root-level control of the host, so it needs isolation of its own (C222). [Choosing a tool](choosing-a-tool.md#artex-against-the-seven-questions) grades this version against the seven questions we'd put to any AI pentest tool.

!!! warning "Mistakes we have seen in public setup guides"
    Guides for running ARTEX at home or on rented servers are multiplying. A popular one from late November 2026, which we don't name, repeated mistakes that each give a hostile target an easy next step: no pinned version; the tool, a model server and the operator's laptop on one flat private network with no access rules; a model server listening on every interface, with no key, allowed to run the model's own code; and the model server's login key kept on the ARTEX machine (C237). Each has a simple fix: pin the version, add access rules so ARTEX reaches only the model, put a key on the model server and bind it to the private address, keep login keys on your own machine, and don't let a model you haven't reviewed run its own code.

## For AI providers and platform operators

If you serve the model, you hold a control point no one else has.

- **You can see what the victim often cannot.** Sustained, tool-driven activity from one identity against third-party systems is visible at the inference boundary (C205). That is a detection signal operators and victims may never see.
- **A claim of authorisation is not authorisation.** ARTEX's prompts assert that every engagement is authorised, and nothing checks it (C184). A system prompt saying "this is an authorised penetration test" proves nothing. Signals at your end, such as what the model is actually doing, against whom and at what tempo, carry more weight than the prompt's claim.
- **Build the shutdown path.** Automated shutdown and abuse-response for autonomous misuse is a concrete, buildable control, and providers are already moving on it (C206).
- **Inherit the containment mindset.** The same prompt-injection and scope weaknesses apply to defensive agents too. Treat an agent's input as untrusted and enforce its limits in code, not in its instructions.

## Our bottom line

Autonomous offensive tools can be run responsibly, and legitimate teams do. But the responsibility is real and it is yours: contain the agent in infrastructure, assume it will try to leave, and be able to stop it instantly. Run it that way, or do not run it.

**Check yourself:** you should now be able to explain why nothing the agent says or decides can be a security boundary, which layers enforce scope, egress and credentials from outside it, why what the target sends back has to be treated as hostile and how files on a target can run code, what ARTEX 0.7.1 fixed and what it left open, and where the kill switch and the logs belong.

<small>Written in November 2026 and reviewed on 7 December 2026 (study version 1.7.1). Tools and reporting change quickly, so check the date before relying on a detail.</small>
