---
title: "Post-quantum migration: a guide and a plan"
description: "What a quantum computer would break, how close it is, and an eight-step plan for moving your organisation to post-quantum cryptography. With a one-page plan builder, a two-sided cheat sheet, a board brief, interactive demos and dated threat meters."
hide:
  - toc
---

# Post-quantum migration: a guide and a plan

In the first week of December 2026 two governments told organisations to move to post-quantum cryptography, in very different words. The NSA told the people who run America's most sensitive systems to move immediately{src:nsa-press}. Britain's NCSC told most organisations to take a measured approach{src:ncsc-statement}. Both are right, because they were written for different readers. Anthropic and OpenAI have since said their researchers found weaknesses in the mathematics of some cryptography in use, but not which algorithms; [our reading of the public evidence](december-2026.md) sets out what probably was found, and how sure we are. [Our video on it](https://youtu.be/eWTUqyXaGKI) walks through the same evidence in ten minutes.

This guide is the companion to [our video on the subject](https://youtu.be/AueWCHQIm6o). It holds everything the video promises: the whole plan, the migration table, the questions for vendors, the brief for your board, and every source.

!!! tip "If you only have five minutes"
    **Start with what has to stay secret longest, stop creating new exposure, and make changing algorithms a setting.** Then [build your one-page plan](plan.md).

<div class="track-grid" markdown="1">

[**Build your plan**<br>Answer three questions about your organisation and get the eight steps tailored to it, with your dates, your vendor questions and your board brief, on one page you can print.<br><span class="track-meta">Tool · two minutes</span>](plan.md){ .track-card }

[**Cheat sheet**<br>One A4 sheet, two sides, as a page and a PDF: the essentials for everyone, and a reference for engineers.<br><span class="track-meta">Reference</span>](cheatsheets.md){ .track-card }

[**For your board**<br>Four sentences that brief a board, five numbers to report every quarter, and short answers to the questions directors ask.<br><span class="track-meta">For CISOs and leaders</span>](board.md){ .track-card }

[**How it works**<br>Qubits, Shor, Grover, lattices and hash signatures, with six demos you can play with. Each has a picture for everyone and detail for the curious.<br><span class="track-meta">Background · interactive</span>](how-it-works.md){ .track-card }

[**For developers**<br>Which libraries to use and on what evidence, tested code for ML-KEM, ML-DSA, SLH-DSA and hybrid TLS in seven languages, the traps, and rules for a coding agent.<br><span class="track-meta">Libraries · code · traps</span>](developers/index.md){ .track-card }

[**Where things stand**<br>Threat meters for each family of algorithms, on a fixed four-point scale, with the date we last checked and the source for every needle.<br><span class="track-meta">Status · reviewed <!--pqc:reviewed--></span>](status.md){ .track-card }

[**Sources**<br>Every source behind the video and these pages, marked by how we know it: read in the original, reported by someone else, textbook, or our own reasoning.<br><span class="track-meta">Reference</span>](sources.md){ .track-card }

</div>

## The short version

- **Nothing has been shown broken in public.** No quantum computer can read your traffic today. None is publicly known; an intelligence agency that built one would have every reason to keep it secret, which is our reasoning and not a report.
- **Key exchange is exposed now.** Anyone who records encrypted traffic today can keep it and decrypt it once a suitable machine exists. For data that must stay secret for ten years, the deadline has in effect already passed.
- **Signatures follow, with long lead times.** A signature can't be forged in the past, so that risk starts when the machine exists. But signing keys are built into certificate authorities, firmware and hardware that take years to replace.
- **Symmetric encryption and hash functions are fine.** AES and SHA-2 stay. The whole problem sits in the public-key half: RSA, Diffie-Hellman and elliptic curves.
- **The replacements exist and are standardised.** ML-KEM for key exchange, normally in a hybrid with an elliptic curve; ML-DSA or SLH-DSA for signatures.
- **The experts disagree about when and agree about what to do.** As Bruce Schneier put it, the reason to do this now is that there is no emergency{src:schneier}.

## The three steps to start on Monday

1. **Change your standard** (step 2): every new system must support post-quantum or hybrid algorithms.
2. **Switch on hybrid key exchange** where it is only a setting (step 5): websites, load balancers, remote access.
3. **Send your vendors the questions** (step 6): which algorithms and when, whether firmware can be updated, and which of your data flows still depend on the old algorithms.

The full plan, with all eight steps, is on the [plan page](plan.md).

## Where things stand today

<!--pqc:meters-brief-->

More meters, the reasoning and the sources are on the [status page](status.md). We review them every month.

<p class="cs-pqc-talk" markdown="1">Want a second pair of eyes on your plan? [Talk to us at Café Security](https://cafesecurity.com/?topic=pqc#contact).</p>
