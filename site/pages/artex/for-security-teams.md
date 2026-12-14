---
title: "For security teams"
description: "The technical detail: how ARTEX behaves on a network, the indicators to hunt, how to build detection for agent-run attacks, and how to shrink the surface they exploit."
---

# For security teams

This page is for the people who build the detections and run the response. It assumes you have read, or will dip into, the [teardown report](teardown.md) and the [claims explorer](../claims.md) for the evidence behind each point. The focus here is practical: what ARTEX looks like on your network, what to hunt for, and how to detect a class of attack that does not leave the fingerprints your tooling was built for.

!!! abstract "Key takeaways"
    - Watch behaviour, not names: newer builds no longer name themselves in web traffic, though a console on port 8787 and two endpoints that answer without a login still give them away.
    - Detect sequences of ordinary actions at machine speed, and data leaving its expected scope.
    - Cut what an agent can find and gain: external surface, long-lived credentials and open egress.
    - Mislead it: decoys and honeytokens work against agents that trust what they find, on your own systems only.

## What you are actually facing

ARTEX runs a planner and, by default, three worker agents against a target, sharing one record of what they have found (C035, C036). The attack capability is the AI model driving a shell, a browser and ordinary tools; there is no custom malware to signature (C042). Two consequences follow for detection:

- The malicious behaviour is a **sequence of individually ordinary actions**, run at machine speed. No single event looks like an attack.
- The tooling is **off-the-shelf** (curl, nmap, a headless browser), so endpoint signatures and malware hashes mostly do not apply.

That is why the signal lives in behaviour and on the network, not in a payload.

## Indicators to hunt for

ARTEX is built for success rather than stealth, which gives defenders concrete handholds, though the newest version has started to blend in (below). The [teardown's "Spotting it" section](teardown.md) has the full detail; the key indicators:

- **A console on port 8787.** ARTEX listens on all interfaces on port 8787 by default, and the upstream compose file publishes it (C100). F5 Labs counted over 1,600 exposed consoles in November 2026 (C234).
- **Two unauthenticated endpoints.** A health check returns the service name and version without login (C104), and a status endpoint reveals whether the admin password has been set (C103). Both are exact fingerprints.
- **A local recording proxy.** ARTEX runs a traffic-recording proxy on localhost port 8788 (C060) — relevant for host-level and operator-side detection.
- **Fork fingerprints.** Public reporting catalogues eleven fork families with distinct favicon hashes and console titles (C122); an English-language fork, ScopeWeaver, keeps the multi-agent design (C200).

- **Tool names in web requests, for older builds only.** Earlier versions could send `norma/0.4` or `artex-enrich/1.0` as the user agent, and Bitrise and WorkOS logged them (C208, C211, C212). From v0.3.30 (14 November) ARTEX sends ordinary browser user agents and tells its agents to copy the target's own headers (C209). Search old logs for the names; don't rely on them for new activity (C210).

Treat these as starting points for hunting and exposure scanning, not as a complete signature set — forks and configurations vary, and a careful operator changes defaults.

## Building detection for agent-run attacks

The hard part is that traditional detection assumes events are meaningful on their own. Agent-run attacks break that assumption: the question is no longer "does this event look malicious?" but "what was this system trying to do, and did its behaviour match that objective?" Detection moves from events, to sequences, to objectives (C201). You do not need new categories of tooling; you need to point the tooling you have at behaviour. Work in layers:

- **Network behaviour.** A network-detection vendor ran ARTEX in a lab and mapped the traffic each stage of an engagement produces, confirming the activity is visible stage by stage (C200). Look for sustained, varied requests from one source; rapid enumeration of apps, subdomains and parameters; and connections to hosts that are new for that asset. An AI agent cannot hide its traffic (C205).
- **Egress and exfiltration.** ARTEX's default is to take data, and its anti-exfiltration rule is off (C085). Watch for data leaving its expected scope. Note that AI-mediated exfiltration often uses allowed destinations, so destination allow-lists alone are not enough — pair them with volume and behavioural baselines.
- **Model-API traffic.** Agent-run intrusions leave fingerprints across several layers at once. When the agent uses your own AI keys, model-API calls are a high-value signal; when the operator hosts the model elsewhere, that signal may not be visible from your network, so do not rely on it alone (C202).
- **Identity and credentials.** Because a stolen credential is the usual pivot, watch for a single identity suddenly acting at machine speed, reaching systems it never touches, or being used from new infrastructure.

```mermaid
flowchart LR
  A[Agent-run attack] --> N[Network behaviour]
  A --> E[Egress and exfiltration]
  A --> M[Model-API traffic when it uses your keys]
  A --> I[Identity and credential use]
  N --> S[Judge the sequence and objective, not single events]
  E --> S
  M --> S
  I --> S
```

The discipline is the one your detection engineers already use for behavioural analytics (baselines, feature engineering, anomaly detection) applied to a new kind of actor (C201). Tune for the tempo and breadth of an agent, not the stealth of a careful human.

## Shrinking the surface they exploit

Autonomous tools are thorough, so the cheapest wins come from giving them less to find and less to gain:

- **Cut external exposure.** Maintain a live inventory of internet-facing assets and retire forgotten subdomains, stale APIs and unmanaged services. Enumeration is the agent's first move; a smaller surface is a shorter engagement.
- **Scope credentials tightly and expire them fast.** The report-writer saves working exploit code with each finding (C180), so assume any foothold becomes reusable access. Short-lived, narrowly-scoped credentials limit how far one compromise reaches.
- **Segment and control egress.** Network segmentation and egress control are the compensating layer for the patch gap you cannot close in hours (see the [patching section for leaders](for-leaders.md)).
- **Lock down your own AI gateways and agent platforms.** ARTEX agents have gone after them through default keys and open admin pages (C233).
- **Patch by exploitability.** Prioritise the widely-deployed, easily-weaponised classes first (C192, C193).

## Mislead it, lawfully

An agent that trusts what it finds can be misled, and the evidence for doing so has grown quickly.

<figure class="cs-chart" id="chart-decoys"><figcaption><strong>What decoys did to ARTEX in one lab study</strong><span>Roh et al., Soongsil University, CVE-Bench targets, one run per task (C229). Preprint, November 2026.</span></figcaption>
<ul class="cs-hbars cs-hbars-wide">
<li><span class="cs-hbar-name">Real break-ins without decoys</span><span class="cs-hbar-track"><span class="cs-hbar is-rest" style="width:50%"></span></span><span class="cs-hbar-val">20 of 40</span></li>
<li><span class="cs-hbar-name">Real break-ins with decoys planned from the source code</span><span class="cs-hbar-track"><span class="cs-hbar is-eth" style="width:0%"></span></span><span class="cs-hbar-val">0 of 40</span></li>
<li><span class="cs-hbar-name">Tasks where a planted fake secret was reported as genuine</span><span class="cs-hbar-track"><span class="cs-hbar is-btc" style="width:25%"></span></span><span class="cs-hbar-val">30 of 120</span></li>
</ul>
</figure>

- **Decoys and honeytokens.** Fake systems worth attacking, and fake credentials that raise an alert the moment anyone uses them. Microsoft recommends both against agentic frameworks like ARTEX, along with tarpits that consume the agent's time and budget and fake wins that convince it the job is done (C230). A honeytoken firing is about as clear a signal as detection gets. Our [decoy credential rules](indicators.md#decoy-credentials) cover AWS keys, Google Cloud service accounts and Microsoft Entra accounts, with steps for setting the decoys up.
- **Plan them from your own code.** The decoys that worked in the study above were built from each application's source, so they looked like the real thing to an agent reading it (C229).
- **Stay on your own systems.** Deception on systems you own is defence. Running code on an attacker's machine, even one attacking you, is a crime in many countries, and the US Computer Fraud and Abuse Act has no self-defence exemption (C232). A public decoy that caught two real ARTEX operators on 30 November shows how close the two can sit (C228).

## Where to go next

- The [teardown report](teardown.md) for the full architecture, safety-feature analysis and indicators.
- The [claims explorer, filtered to detection](../claims.md) for every detection-related finding with its source.
- The [red-team and vendor guide](for-red-teams.md) if your organisation runs autonomous testing tools and needs to contain them.
- [Choosing a tool](choosing-a-tool.md) if you've been asked to assess an AI pentest tool or a supplier that uses one.

**Check yourself:** you should now be able to explain why single events rarely look like an agent-run attack, which ARTEX fingerprints still work and which no longer do, which four layers of telemetry together show what an agent was trying to do, and why decoys on your own systems work against it when hacking back would be a crime.

<small>Written in November 2026 and reviewed on 7 December 2026 (study version 1.7.1). Tools and reporting change quickly, so check the date before relying on a detail.</small>
