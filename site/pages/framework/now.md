---
title: "Where things stand: AI as a weapon, autumn 2026"
description: "Our dated commentary on August to December 2026: AI attack agents, governments saying their own systems were hit with AI tools, AI-found critical flaws, how well the AI's part in each case is evidenced, and what to do, by role."
---

# Where things stand: AI as a weapon, autumn 2026

!!! abstract "Key takeaways"
    - Attackers now hand whole stretches of an intrusion to AI agents, and governments say so about attacks on their own systems.
    - The methods are familiar. Speed, persistence and cost are what changed.
    - AI is finding real critical flaws, mostly for defenders so far, and fixing them has become the bottleneck.
    - What works is unglamorous: patch exposed systems in days, remove exposed secrets, and agree in advance who can switch things off.

*Reviewed <!--fw:reviewed-->; next review due by <!--fw:next-review-->. This page is our commentary: facts carry their sources, and judgements are marked as ours.*

Between August and December 2026, AI went from an occasional factor in reported attacks to a regular feature of official statements. This page sets out what happened, how well the AI's part in each case is shown, what it means for AI-found software flaws, and what to do about it. It applies the [risk map](map.md) and [Feed, Behaviour and Impact](cia-fbi.md) to the <!--fw:count-recent--> cases from these months.

## What happened, August to December { #timeline }

<!--fw:timeline-->

## What changed, and what didn't { #what-changed }

Where the way in is known, it was usually a weakness that was already known. React2Keys exploited a flaw from 2025 ([source](sources.md#cloudsek)). The UK's National Cyber Security Centre says the rise in AI-driven attacks since September has been aimed at long-tolerated weaknesses ([source](sources.md#techcrunch-ncsc)). Amazon, writing about ARTEX, said none of the techniques it saw were new, and that what AI agents change is speed and persistence ([source](sources.md#thn-amazon)). There were exceptions: Cairn's agents found a previously unknown flaw ([source](sources.md#aws-cairn)), and the attackers of Mitel MiCollab used five ([source](sources.md#securityweek-mitel)).

The speed shows in the reported timings. Some ARTEX intrusions went from first targeting to privileged access in under three hours ([source](sources.md#fbi-flash)), and Cairn's agents took about 11 minutes from mapping an application to writing files on it ([source](sources.md#aws-cairn)). Our reading is that cost changed too: when the work is automated, small organisations that were never worth a person's time become worth an agent's.

What has not changed, in our assessment, is what stops it. An agent that probes everything reachable is stopped by the same things that stop a person: less exposed to the internet, flaws patched sooner, fewer credentials that never expire. What the speed changes is who can respond in time. A team that relies on a person noticing an alert has minutes, which is why the agencies now advise automating containment.

## What an attack framework is { #frameworks }

ARTEX and Cairn are not AI models. Each is a [harness](../glossary/index.md#harness): software that gives a model tools, such as a shell and a browser, passes it the results and asks for the next step. The framework drives whichever model it is given.

That matters for defence in two ways. A model's own safeguards protect only as far as the attacker's choice of model allows, and open-weight models, which anyone can download and run, carry no safeguards beyond their training. The UK AI Security Institute finds the best of them match closed models released four to seven months earlier on its cyber tests ([source](sources.md#aisi-openweight)). So, in our view, neither blocking one named tool nor relying on AI companies' refusals will hold for long.

Frameworks are also software, with ordinary weaknesses. Researchers cited by the US Federal Bureau of Investigation found more than 1,600 ARTEX consoles exposed online ([source](sources.md#fbi-flash)), and Cairn's operator left it online without a password, which is how Amazon could read its prompts ([source](sources.md#aws-cairn)). A framework also reads what its targets serve it, so Feed applies to the attacker's AI too: Endor Labs and NebuSec showed that a target's web page could take over ARTEX ([source](sources.md#endor)).

## How sure are we that AI was involved? { #evidence }

"AI-enabled" can mean anything from a phishing email written with a chatbot to an agent running the whole intrusion, and official statements rarely say which. We grade every case for how well the AI's part is shown.

<!--fw:grades-->

Our reading: the cases that drew the most attention, the attacks on governments, are among the least evidenced. The European Commission, the UK and Canada have each said AI was used, and none has said what showed it. That is no reason to doubt them, since agencies often hold detail back while they investigate. It is a reason to read "AI-enabled" as a claim rather than a finding until the evidence is published.

A note on names: the US Federal Bureau of Investigation's December warning calls these tools "Super Intelligence (SI)" ([source](sources.md#fbi-psa)). The label describes automation; nothing in the cases above suggests a mind beyond human ability.

## AI and critical software flaws { #bugs }

Finding a flaw is not a harm in itself; what matters is who finds it and how fast it is fixed. The table lists the autumn's cases in which AI found or exploited a flaw, defenders first.

<!--fw:bugs-->

On the defenders' side the numbers are large. Calif and Wiz independently found PHP2Shell, critical flaws that had sat in PHP for more than a decade, with AI models' help ([source](sources.md#decoder-php2shell)). Anthropic's Project Glasswing had reported 5,087 findings to maintainers by 2 November, of which 629 had been patched upstream ([source](sources.md#anthropic-cvd)). VulnCheck counts the findings differently and questions how many are real ([source](sources.md#infosec-vulncheck)). The two sets of figures disagree, but both show far more found than fixed.

On the attackers' side the well-evidenced cases are few: Amazon's account of Cairn's agents finding and exploiting a flaw in MONAI Label by themselves ([source](sources.md#aws-cairn)), and Google's reports of an exploit it believes was developed with AI and of a framework that turns published patches into exploits ([source](sources.md#gtig-nov)). The Mitel MiCollab attacks are often listed with these, but there AI help is only suspected ([source](sources.md#securityweek-mitel)).

Our reading: in the well-evidenced attacker cases, the flaw was either in less-scrutinised software, a research tool for medical imaging, or came from a patch that was already public. We know of no well-evidenced case yet of attackers' AI finding a new flaw in widely used, well-maintained software. PHP2Shell shows that such flaws exist and that AI can find them. Someone tried to exploit it four days before the patches came out, and nobody has shown how they learnt of it ([source](sources.md#aws-php2shell)). So we would not rely on that lasting. The practical consequence today is that a published patch starts the clock for automated exploit-writing, so how quickly you apply it matters more than it did.

## The other three regions { #other-regions }

The autumn's cases were not all attacks with AI. In AI as a target, decoy prompts showed AI providers leaking what customers had sent them ([source](sources.md#bleeping-openrouter)), and an intruder got inside a confidential AI service through its inference software ([source](sources.md#near-report)). Both are reminders that an AI supplier is a supplier, with the usual questions about what it holds and how it is secured. In AI going wrong, Reuters' tests found Meta's Muse agent reading another app's messages through device permissions ([source](sources.md#tnw-muse)). In AI as the climate, one Microsoft 365 outage broke the connectors of two AI companies' tools at once ([source](sources.md#secaffairs-outage)).

## What is going right { #going-right }

Three things favour defenders, in our reading.

- **Defenders' AI found the biggest flaw of the autumn,** and the people who found PHP2Shell reported it, so patches existed when it became public ([source](sources.md#wiz-php2shell)). The head start was short: exploitation attempts began four days before the release and picked up within hours of it ([source](sources.md#bleeping-php2shell)).
- **Attack agents are loud and easily misled.** The US Federal Bureau of Investigation's alert says ARTEX produces high volumes of noisy traffic, though its speed leaves little time to respond ([source](sources.md#fbi-flash)). Decoys have caught live ARTEX operators and taken over the tool itself ([source](sources.md#nebusec)).
- **The attackers' own tooling is often poorly secured,** which is how Amazon came to read Cairn's prompts and outputs ([source](sources.md#aws-cairn)).

## Where this sits on the map { #map }

<!--fw:map-recent-->

Our reading of the map: most of the autumn's cases sit in two places. The country ring of AI as a weapon has filled up, with attacks on the European Commission, a UK government department, Canada's export-permit system and Swiss operators. The climate region holds the fixing problem: AI finds flaws faster than maintainers can fix them, and everyone shares the backlog. A few cases show AI as a target somewhere unexpected, in the attackers' own frameworks, turned against them by decoys.

## What to do { #what-to-do }

Checked in December 2026. The advice combines what the agencies recommend, with sources, and our own suggestions, marked as ours.

If you do only three things, we suggest these: patch what faces the internet within days; take management consoles and AI tools off the open internet and replace any credentials that were exposed; and agree now who may switch a service off, and which actions your AI tools may not take without a person approving.

### Boards and chief executives

We suggest asking your teams four questions:

- How quickly do we patch the systems that face the internet, and who checks?
- Who can switch off a service in the middle of the night, and have we agreed that in advance?
- Do any of our AI tools act on outside content, such as emails, invoices or tickets, without a person approving?
- Which suppliers hold our prompts and data, and what do they keep?

### Security teams

- **Patch internet-facing systems in days, not weeks.** Most confirmed intrusions this autumn used known flaws in exposed systems (our reading of the cases above).
- **Take consoles, AI tools and their keys off the open internet, and change default credentials.** Amazon saw agents hunting AI providers' keys in self-hosted AI tools, using default administrator credentials among other routes ([source](sources.md#thn-amazon)).
- **Rotate secrets after you patch.** A patch closes the flaw but does not revoke what was stolen through it, and React2Keys was about stolen credentials (our suggestion).
- **Automate containment, with people overseeing the outcome, and vet indicators before you block them,** as the US Federal Bureau of Investigation advises ([source](sources.md#fbi-psa)).
- **Require a person's approval before internal AI tools that read outside content make payments, change records or alter settings** ([source](sources.md#fbi-psa)).
- **Use decoys and canary tokens on your own systems.** Dragos's decoy credentials exposed leaking AI providers ([source](sources.md#bleeping-openrouter)), and NebuSec's decoys caught live ARTEX operators ([source](sources.md#nebusec)). Hacking back is a different matter: NebuSec warns that it is illegal in many jurisdictions.

### Technical readers

- Load the indicators from the December warning, 102 IP addresses and an ARTEX user agent, into your monitoring once you have vetted them ([source](sources.md#fbi-psa)). Our [ARTEX indicators page](../artex/indicators.md) has detection rules.
- Follow the November ARTEX alert's advice: list every internet-facing application, restrict cloud administration and other management interfaces to trusted networks, apply least privilege to application permissions and watch for credentials being added, rate-limit high-impact APIs and partner portals, scan code and configuration for embedded secrets, and preserve logs before you clean up ([source](sources.md#fbi-flash)).

### Everyone

- **Agree a secret word or phrase with your family,** and ask for it if a caller says a relative is in trouble, as the US Federal Bureau of Investigation advises ([source](sources.md#fbi-psa-2024)).
- **Check what your AI assistant can read.** On a phone, notification access lets an app read other apps' messages; on a computer, accessibility permissions can do the same. We suggest this after Reuters' tests of Meta's Muse ([source](sources.md#tnw-muse)).
- **Be wary of messages about a breach that is in the news.** In our view they make easy cover for a scam, so contact the organisation through a number or address you already have.

## What we don't know { #unknowns }

- **How many attacks use AI.** No one publishes a baseline, and the UK's "marked rise" is not quantified ([source](sources.md#techcrunch-ncsc)), so claims of growth cannot yet be checked.
- **What "AI-enabled" means in the government cases.** None of the governments has said what evidence points to AI.
- **How often attackers find new flaws with AI.** The well-evidenced cases can be counted on one hand.
- **Whose interest the reports serve.** Several of the best accounts come from companies that sell security products or AI models, which have reasons to stress the threat. Their technical detail is still the best evidence there is.

## Check yourself

You should now be able to say what changed in AI-assisted attacks this autumn and what didn't, explain the evidence grades and why the government cases are graded B, and name three things your organisation should do first.

**Previous:** [2. CIA and FBI](cia-fbi.md) · **Next:** [Sources](sources.md)
