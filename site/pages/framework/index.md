---
title: "The AI risk map, and CIA and FBI"
description: "Two models for thinking about AI and security: a map of AI risks by who is driving them and who is harmed first, and Feed, Behaviour and Impact for any AI system you run, alongside the classic CIA triad. With a dated review of the autumn 2026 rise in AI-assisted attacks."
hide:
  - toc
---

# The AI risk map, and CIA and FBI

!!! abstract "Key takeaways"
    - Every AI risk has a driver: someone using AI as a weapon, an attack on AI, many people using AI at once, or AI going wrong.
    - Then ask who is harmed first: you, your organisation, your country or the world.
    - For any AI system you run, ask what it reads, what it does and how far the damage can spread.
    - The classic CIA checks still matter, but an AI system can pass all of them and still leak data.

*Version <!--fw:version-->, reviewed <!--fw:reviewed-->.*

This guide sets out the two models our videos use to think about AI and security, in one place you can cite, question and check. The first is a map of AI risks. The second, Feed, Behaviour and Impact, is a set of questions for any AI system that reads, decides and acts, and it sits beside the classic confidentiality, integrity and availability triad. A third page applies both to what has happened since August 2026, when reports of attackers handing whole stretches of an intrusion to AI agents went from rare to regular.

Both models are our own. We say where they borrow from others and how they compare with the frameworks that governments and standards bodies publish. Every case in the guide carries its sources and a grade for how well the AI's part in it is shown.

!!! note cs-compact "Two meanings of FBI"
    In this guide, FBI means Feed, Behaviour and Impact. Where we cite the US Federal Bureau of Investigation, we write its name in full.

## The whole idea on one screen

Two questions place any AI risk on the map: who is driving it, and who is harmed first. Three more apply to any AI system you run or depend on: what does it read, what can it do, and how far can the damage spread? Underneath sits the oldest question in security, whether the software keeps data private, correct and available.

<!--fw:lenses-->

Each lens answers a different question, so they work together. The map shows which kinds of risk exist and whom they reach. Feed, Behaviour and Impact show how one of your own AI systems could be turned against you and how far the damage could go. The CIA triad shows whether the software around it holds. That division of labour is our own reading, and the pages that follow explain it.

## Where to start

Pick the path closest to your job. Each one links to the rest.

<div class="track-grid" markdown="1">

[**I sit on a board or run an organisation**<br>What changed this autumn, and the questions to ask your teams.<br><span class="track-meta">Start with: what to do</span>](now.md#what-to-do){ .track-card }

[**I run security**<br>Feed, Behaviour and Impact, the controls for each, and how well the AI's part in the autumn's attacks is evidenced.<br><span class="track-meta">Start with: CIA and FBI</span>](cia-fbi.md){ .track-card }

[**I build or run AI systems**<br>How an AI system can pass a security audit and still leak data, and how to limit how far damage spreads.<br><span class="track-meta">Start with: the EchoLeak step-through</span>](cia-fbi.md#echoleak){ .track-card }

[**I want to understand it, or protect myself**<br>The map of AI risks with real cases, from cloned voices to assistants that read more than they should.<br><span class="track-meta">Start with: the map</span>](map.md){ .track-card }

</div>

## The guide

<div class="track-grid" markdown="1">

[**1. The AI risk map**<br>Four regions, four rings, the rules for placing a case, and <!--fw:count-cases--> cases with their sources.<br><span class="track-meta">Model · interactive map</span>](map.md){ .track-card }

[**2. CIA and FBI**<br>What the classic triad protects, why AI systems need more questions, and what to do about each one.<br><span class="track-meta">Model · step-through · dials</span>](cia-fbi.md){ .track-card }

[**3. Where things stand: AI as a weapon**<br>Our commentary on August to December 2026: attack agents, official warnings and AI-found flaws, with every case graded.<br><span class="track-meta">Commentary · reviewed <!--fw:reviewed--></span>](now.md){ .track-card }

[**Sources**<br>Every source, marked by how we know it.<br><span class="track-meta">Reference</span>](sources.md){ .track-card }

</div>

## The videos

The map comes from our video [AI Security Is Bigger Than You Think. Here's the Whole Map.](https://youtu.be/HEgLciprpy0), and Feed, Behaviour and Impact from [Why the CIA Triad Fails AI Security](https://youtu.be/kyFyf-6hko4). The guide holds what the videos point to: the definitions, the rules for placing a case, the controls and every source.

## Versions

<!--fw:changes-->

## Check yourself

You should now be able to name the four regions and the four rings, say what the three FBI questions ask, and explain why the CIA checks alone are not enough for an AI system.

**Next:** [1. The AI risk map](map.md)
