---
title: "Post-quantum migration: build your one-page plan"
description: "A free, private plan builder for post-quantum migration. Answer three questions and get the eight steps tailored to your organisation, with your deadlines, vendor questions and a board brief, on one page to print or paste."
hide:
  - toc
---

# Build your one-page plan

The plan has eight steps, and not every part of an organisation needs all eight. Answer three questions and the page below becomes your plan: the steps you need, the ones that are urgent for you, your dates, the questions for your vendors and four sentences for your board. It updates as you tick.

!!! note "Private by design"
    Nothing you enter leaves your browser. Your answers are saved in this browser only. A profile link carries your answers in the part after `#`, which browsers don't send to any server, but anyone you give the link to can read them.

<div id="pqc-plan" markdown="0">
<noscript><p>The plan builder needs JavaScript. The whole plan is written out below, so you can still use it.</p></noscript>
</div>

## The whole plan

This is the plan from the video in full, for reading or for copying into your own document. The builder above selects from it.

### First, your profile

**Is anyone making you do this?** If you supply the US government, yes, and there are dates attached. If you're a regulated financial firm, your supervisor either expects it already or soon will. For most other organisations it is guidance, at least for now, although a large customer can turn it into a requirement by writing it into your contract. The dates are on the [cheat sheets](cheatsheets.md#deadlines).

**How much of the cryptography is yours to change?** Think of three roles, and expect to hold more than one.

| Role | Examples | What you need |
| --- | --- | --- |
| **You rent it** | Standard laptops, cloud services, software as a service | Steps 2, 5 and 6. Most of the change arrives in updates, but your own settings and certificates still need checking: a provider's upgrade doesn't change those for you. |
| **You run or build it** | Custom applications, your own servers, your own certificates | All eight steps. |
| **You provide it to others** | A service or a product your customers depend on | All eight, and this part of the business moves first: your customers' deadlines become your deadlines. |

**Two things make it more urgent, whichever roles you hold.** If your data has to stay secret into the 2030s, step 5 is urgent. If you depend on equipment that will still be in service after 2035, such as industrial control systems, medical devices or payment terminals, step 7 is urgent too.

### The eight steps

**1. Own it.** Name one accountable person, find a board sponsor and get a budget, and take your target dates from whoever regulates you. Nobody can tell you the cost before you've done your inventory. The US government's own estimate for its civilian systems is about $7 billion, which it calls a rough order of magnitude, and a large part of that is replacing hardware that can't be upgraded{src:omb-cost}. So price the first year now, estimate the rest once you have the inventory, and buy equipment that supports post-quantum algorithms at your next scheduled refresh. Replacing equipment early to meet a deadline is where the cost multiplies. The one cost no budget fixes later is the data that was recorded before you switched.

**2. Stop creating new exposure.** Change your cryptography standard so that every new system must support post-quantum or hybrid algorithms. Put the same requirement into every new purchase and every internal project. If you sell products or services, it has to be in those too, because your customers will be asking you the vendor questions from step 6. It costs almost nothing, and the problem stops growing today.

**3. Find where your cryptography is.** That means web traffic, VPNs, remote access, certificates and code signing. Include your AI systems: every agent identity, signed tool call and model download depends on the same public-key algorithms, and the prompts and data you send to a model are traffic someone could record today. The NSA's own list of six actions starts with an inventory{src:nsa-advisory}. You don't need a complete one before you act. LGT, a private bank doing this now, says that trying to do everything at once makes the programme unmanageable, so they work in waves{src:lgt}.

**4. Rank what you've found.** Score each system on how serious and long-lived the exposure is, and on how long the fix will take. Europol's Quantum Safe Financial Forum has published a method for exactly this. In its worked examples, payment terminals come out as high priority because they are replaced only every five to seven years, while public websites come out as an easy early win{src:europol}.

**5. Take the quick wins.** Turn on hybrid key exchange wherever it is just a setting, such as websites, load balancers and remote access. Hybrid means the old algorithm and the new one are used together, so an attacker has to break both. The NSA's December 2026 advisory lists post-quantum or hybrid key exchange in TLS 1.3 among its immediate actions{src:nsa-advisory}. Then test the whole path from end to end: when LGT switched its online banking, the cryptography itself worked, and the failures turned up in load balancers and content delivery networks. Once everything works, switch the old defaults off. The setting names are on side 2 of the [cheat sheet](cheatsheets.md#side-2).

**6. Bring your vendors with you.** Much of your cryptography belongs to your suppliers. Australia and the United States have published a list of questions to ask them{src:asd-vendors}, and three are worth using at every renewal:

1. Which post-quantum algorithms will you support, and when?
2. Can your firmware be updated to post-quantum signatures?
3. Which of our data flows still depend on the old algorithms?

Treat three answers as red flags: one with no dates in it, “we're waiting for the standards” (three are final), and firmware that can't be updated. Where a supplier isn't ready yet, our advice is to get a written commitment to deliver the update, with a date.

**7. Plan the slow part, which is signatures.** Certificates, code signing, firmware and the hardware that protects your keys take the longest, because some of it can only change when the hardware does, so line these up with your refresh cycles. Start with firmware signing: the NSA points out that firmware-signing algorithms are often locked in for the life of a system{src:cnsa-faq}, so they have to be right on the day you buy it. If you sell products that are already in your customers' hands, publish a dated roadmap and an upgrade path. For anything that cannot be upgraded, the NSA's advice is to contain it and watch it: isolate the system, and monitor live traffic for old cryptography still in use{src:nsa-advisory}.

**8. Make it swappable, and measure.** The standards will change again: Germany advised against one algorithm for new systems within months of it becoming an international standard{src:bsi-tr-02102}. So put your cryptography in shared libraries, automate key rotation, and make changing an algorithm a setting and not a project. Then report [five numbers](board.md#five-numbers-every-quarter) to your board every quarter.

### Which guidance this follows

The eight steps are our own arrangement, built from the official guidance, and they don't replace it. If an auditor, a customer or a regulator asks which framework you are following, this table shows where each step sits in the four documents most organisations will be measured against. The builder above lists the ones that match the places you ticked.

<!--pqc:crosswalk-->

A dash means the document doesn't address that step directly, in our reading. The mapping is ours and none of these bodies has endorsed it, so quote the original document, and not this page, when you need to show compliance. For ranking in step 4, Europol's Quantum Safe Financial Forum has published a scoring method{src:europol}. Singapore's financial regulator is not in the table because its circular is still a proposal; its milestones are on the [status page](status.md).

### If you keep one sentence

Start with what has to stay secret longest, stop creating new exposure, and make changing algorithms a setting.

<small>The builder's code is in the [research repository](repo:site/assets/javascripts/pqc-plan.js) (MIT licence). Dates come from [one data file](repo:site/data/pqc.json), reviewed monthly.</small>
