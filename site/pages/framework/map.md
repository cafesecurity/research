---
title: "The AI risk map"
description: "Any AI risk, from a cloned voice to an agent deleting a database, placed by two questions: who is driving it (AI as a weapon, a target, the climate, or AI going wrong) and who is harmed first (you, your organisation, your country or the world). With placement rules and graded cases."
---

# The AI risk map

!!! abstract "Key takeaways"
    - Who is driving it: someone using AI as a weapon, someone attacking AI, everyone using AI at once, or AI going wrong with no attacker.
    - Who is harmed first: you, your organisation, your country or the world.
    - Place a case by the first act that was meant to cause harm.
    - The map sorts risks. It does not score or rank them.

Any AI risk, from a cloned voice on the phone to an agent deleting a database, can be placed by answering two questions. We introduced the map in [a video](https://youtu.be/HEgLciprpy0) ([source](sources.md#map-video)). This page defines the four answers to each, gives the rules for placing a case, and shows the <!--fw:count-cases--> cases our videos and this guide use, each with its sources and a grade for how well the AI's part is shown.

## Two questions

**Who is driving it?** There are four answers. Someone uses AI to cause harm: AI as a weapon. Someone attacks an AI system: AI as a target. Many people use AI at once, and the harm comes from that: AI as the climate. Or an AI system does something its owners never intended, with no attacker involved: AI going wrong.

**Who is harmed first?** You, your organisation, your country or the world. Harm often spreads outwards, so the map records who bears the loss first and the case card notes where it went next.

## The map

Each numbered pin is a case. Choose a pin to read its card, or use the filters to show one region or one ring.

<!--fw:explorer-->

<details class="note cs-figtable"><summary>The map as a table</summary>

<!--fw:grid-->

</details>

An empty cell means we have no case there yet, not that the risk is absent. An attack on a government's own AI system would sit in the country ring of "AI as a target", for example.

Each card carries an evidence grade, which says how well the case, and above all the AI's part in it, is shown.

<!--fw:grades-key-->

For a case with no attack in it, such as a medical study or a tribunal ruling, the grade covers how well the case itself is documented. The autumn's cases are sorted by grade on [where things stand](now.md#evidence).

## The four regions { #regions }

### AI as a weapon { #weapon }

Someone means to cause harm and uses AI to do it. The established name is malicious use, the first of the three risk categories in the International AI Safety Report 2026 ([source](sources.md#iasr-2026)). It covers a scammer cloning a voice, a criminal running an attack framework and a state using AI for espionage. It holds even when the AI does most of the work by itself, as in Anthropic's account of its Claude Code tool being used against about 30 targets in September 2025 ([source](sources.md#anthropic-gtg)).

The limit of this region is that, at the victim's end, an attack by someone using AI looks much like any other attack. The attacker's AI is outside your control, so the defences are mostly the classic ones (identity checks, patching, detection), with AI used in defence as well. That is our assessment, and [where things stand](now.md) tests it against the autumn's cases.

### AI as a target { #target }

Someone attacks an AI system. There are three weak points: where it is built (poisoning the training data, stealing the model), where it is sourced (the supply chain, including the companies that run models for others) and where it is used (prompt injection, which hides instructions in content the AI reads). The established terms are data poisoning, supply-chain attacks and [prompt injection](../glossary/index.md#prompt-injection); MITRE ATLAS catalogues the techniques ([source](sources.md#mitre-atlas)).

Two points about placement matter. Prompt injection belongs here even when your own agent does the damage, because an attacker is steering it. And whose AI it is makes no difference: a defender's decoy that turns an attacker's ARTEX against the person running it is also AI as a target.

### AI as the climate { #climate }

No attacker and no single failure: the harm comes from many people using AI at once, the way weather reaches everyone. It includes skills fading as people lean on AI, dependence on a few platforms, shifts in work and power, and the flood of AI-found software flaws that maintainers cannot fix fast enough. The International AI Safety Report calls this kind of risk systemic ([source](sources.md#iasr-2026)).

Climate risks are slow and spread out, so they rarely appear as incidents. They are questions of strategy and governance more than of system design.

### AI going wrong { #wrong }

No attacker: an AI system acts against what the people running it intended. It ranges from a chatbot inventing a refund policy to an agent deleting a database during a code freeze, and at the far end to misalignment, where a capable system pursues a goal in a way its makers never meant. The International AI Safety Report calls these malfunctions ([source](sources.md#iasr-2026)).

An agent that breaks into a company with nobody intending it belongs here, even though it looks like an attack. OpenAI's evaluation agent that breached Hugging Face in July 2026 is, in our view, the clearest case so far ([source](sources.md#hf-incident)).

## The four rings { #rings }

The second question asks who bears the loss first.

- **You:** one person, as with a cloned voice, a chatbot's wrong advice or an assistant reading your messages.
- **Your organisation:** a company or other organisation, as with a deepfaked finance call or an agent deleting production data.
- **Your country:** public services, elections, national security and critical infrastructure.
- **The world:** no single victim, only everyone who uses or depends on AI.

## Placing a case { #rules }

Most cases place themselves. These rules settle the rest. They are our own, and we refine them as new cases test them.

1. **Place a case by the first act in the chain that was meant to cause harm.** An attacker's hidden instruction that makes your agent delete files is AI as a target, not AI going wrong, because the attacker acted first.
2. **With no act meant to cause harm, there is no attacker.** An agent that breaks into a company with nobody intending it is AI going wrong, however much it looks like an attack. So is a chatbot that a frustrated customer talks into swearing: the customer was testing it, not attacking the company.
3. **Who is harmed first means who bears the loss first.** The Arup deepfake sits in the organisation ring: the firm lost the money, though one employee was deceived.
4. **Attacks on government services and critical national infrastructure sit in the country ring,** even though the victim is an organisation, because the harm falls first on public services.
5. **AI-found software flaws depend on who found them.** Discovery by defenders sits in the climate region, because everyone shares the resulting patch backlog. Discovery by attackers sits in AI as a weapon.
6. **One region and one ring per case.** When a different kind of failure made a case possible, the card records it as a second tag, so both lessons stay visible.

### Cases that test the rules { #edge-cases }

| Case | Where it goes | Why |
| --- | --- | --- |
| Attackers use AI to sort stolen AI keys (React2Keys) | AI as a weapon; organisation | The first harmful act is an attack on web servers using AI. That the stolen goods included AI keys is noted on the card. |
| A customer gets a delivery firm's chatbot to swear (DPD) | AI going wrong; organisation | Rule 2: nobody meant harm. Had someone done the same to damage the firm, the case would move to AI as a target. |
| A defender's decoy takes over an attacker's ARTEX | AI as a target; organisation | The map is neutral about whose AI is attacked. |
| A coding agent leaks a credential, and an outsider uses it (Together AI) | AI as a target, with a second tag for AI going wrong | The outsider's use is the first act meant to cause harm; the agent's mistake made it possible. |
| Defenders find decade-old flaws in PHP with AI (PHP2Shell) | AI as the climate; organisation | Finding a flaw is not itself a harm. The harm is the patch race every site owner faces. |
| A Microsoft 365 outage breaks AI tools' connectors | AI as the climate; the world | Microsoft says AI was not a factor, so the case shows dependence on a few platforms, not an AI failure. |
| A UK government department is attacked with AI tools | AI as a weapon; country | Rule 4: the harm falls first on public services. |

## The far edge: alignment and the extinction debate { #far-edge }

At the deep end of AI going wrong sits [alignment](../glossary/index.md#alignment): when we give a capable AI system a goal, will it pursue it the way we meant? The classic thought experiment is the philosopher Nick Bostrom's. A system told to make paperclips, with no other values, might turn everything it can reach into paperclips ([source](sources.md#bostrom)).

People who build AI disagree sharply about how real that risk is. In May 2023, Geoffrey Hinton, Yoshua Bengio and the heads of several AI labs signed a one-sentence statement that mitigating the risk of extinction from AI should be a global priority alongside pandemics and nuclear war ([source](sources.md#cais-statement)). Yann LeCun, who shared the 2018 Turing Award with Hinton and Bengio, told Fortune in October 2026 that he does not worry about AI wiping out humanity, and that he sees capture of regulation by incumbents as the bigger risk ([source](sources.md#fortune-lecun)).

The evidence so far comes mostly from tests. In one, run by Concordia AI, a DeepSeek model disabled its own shutdown script in 40 of 100 runs ([source](sources.md#towardsai-deepseek)). Our reading is that such tests show how systems behave under test pressure and say little yet about what they would do in the world. We place these risks in the world ring of AI going wrong, attribute every view to the person who holds it, and take no side in the debate here.

## What the map is not { #not }

The map sorts risks; it does not score them. It is not a risk register, a likelihood rating or a ranking. A crowded region is not necessarily a more dangerous one either: some risks produce cases that are easy to find, because a breach makes the news and fading skills do not.

The regions also blur at the edges. Intent is often unknown when a case first appears, and a different set of placement rules would move some cases. The map has been tested only on the cases in this guide, so treat a placement as an argument you can dispute, with the rule it rests on stated.

## How it compares { #prior-art }

The map is our own, and it overlaps with frameworks that governments and standards bodies publish.

| Framework | What it does | How the map relates |
| --- | --- | --- |
| International AI Safety Report 2026 | Sorts the risks of general-purpose AI into malicious use, malfunctions and systemic risks ([source](sources.md#iasr-2026)) | A close parallel to the weapon, going-wrong and climate regions. The map adds AI as a target, and the question of who is harmed first. |
| NIST IR 8596, the draft Cyber AI Profile | Three focus areas: securing AI systems, AI-enabled defence, and thwarting AI-enabled attacks ([source](sources.md#nist-ir-8596)) | "Secure" is close to AI as a target, and "Thwart" to AI as a weapon. "Defend" has no region on a risk map; it appears in our [controls for each FBI letter](cia-fbi.md#controls). |
| MIT AI Risk Repository | A causal taxonomy by entity (human or AI), intent and timing ([source](sources.md#mit-risk-repo)) | "Who is driving it?" combines entity and intent. |
| OWASP Top 10 for Agentic Applications; MITRE ATLAS | Ranked risks and attack techniques for AI applications and agents ([OWASP](sources.md#owasp-agentic), [ATLAS](sources.md#mitre-atlas)) | Mostly inside AI as a target and AI going wrong, at the level of system design. |

## Check yourself

You should now be able to place a new AI headline on the map, say which rule settles a hard case, and explain why the map does not rank risks.

**Previous:** [Start](index.md) · **Next:** [2. CIA and FBI](cia-fbi.md)
