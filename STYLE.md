# House style

How Café Security Research writes and illustrates. Write the way a good researcher explains their field to an intelligent reader from another field: exact about what is known, honest about what isn't, and never harder to read than the idea requires. This applies to every page, report, diagram and claim.

## Base references

- **Spelling and grammar:** British English (-ise, -our, "whilst" avoided). When in doubt, follow the **GOV.UK style guide**: it is written for plain English and a broad professional audience, and has an A-to-Z of words to avoid. Like GOV.UK, we use double quotation marks in body text.
- **Tone:** short, concrete and sceptical of hype, in the spirit of **The Economist Style Guide**. State the fact, cite it, move on.
- **Explaining:** the model is a scientist who writes first-rate papers explaining their subject to the public, as Richard Feynman did. Scholarly in its care, never stuffy.

## Voice

1. **Precise, not wordy.** Choose the word that rules out the wrong reading, then stop. Words such as "broken", "secure" and "safe" mean nothing until we say against what and at what cost: "the best published attack needs about 2^128 steps", not "considered very secure".
2. **Scholarly, not stuffy.** Keep apart what is established, what is claimed and what is our own inference, and label each. Qualify only where the evidence needs it, and say exactly how ("as far as anyone has published"), never with fog ("arguably", "it could be said"). Name who holds a view rather than writing "it is believed that".
3. **Idea first, name second, caveat third.** Describe what a thing does in ordinary words, then give its proper name, then its limits. Feynman explains why water forms drops before he says "surface tension".
4. **Technical terms are welcome; unexplained ones are not.** Use the term a specialist would use, define it the first time, and keep it fixed. Use the established term rather than a metaphor ("attack surface", not "front door").
5. **Numbers carry their unit, date and source.** When sources disagree, give the range and cite each.
6. **Say what we don't know,** plainly and in the same register as what we do know.
7. **Write as you would say it to a colleague.** Full sentences with a subject and a verb; no clipped labels or fragments for drama, and no lists read out as strings of short sentences. Vary sentence length. Active voice: name who does what.
8. **Define a term once, then use it consistently.** Don't vary "finding", "result" and "discovery" for elegance; pick one.

### Before and after

| Before | After | Why |
| --- | --- | --- |
| Estimates falling, no machine. | The estimated size of machine needed to break Bitcoin's curve fell in 2026, to about 1,200 error-corrected qubits. No machine that size is publicly known. | Says what was estimated, by how much, and when. |
| Nothing is proved to be one-way. A function counts as one-way when… | A one-way function is quick to compute and, in practice, impossible to undo… There is a caveat: nobody has proved that no faster way exists. | Idea first, caveat after. |
| Hash-based signatures resist efficient threshold signing. | No efficient way is known to split a hash-based signing key among several signers. | Same precision, no jargon left unexplained. |
| MPC wallets. | What is sold as an "MPC wallet" is, more precisely, a threshold signature scheme: multi-party computation applied to signing. | The loose industry term is named and then made exact. |

## Words and phrases we don't use

These read as filler or as machine-written text. Cut them or use the plain word.

- **Never:** land (figurative, as in "how this lands"), shape (figurative, as in "the shape of the problem"), delve, leverage (as a verb), harness (as a verb), unlock, realm, landscape (as a metaphor), tapestry, cutting-edge, game-changer, seamless, robust (as vague praise), utilise, foster, navigate (as a metaphor), underscore, showcase, pivotal, crucial (as filler), vibrant, ever-evolving, arguably, "it is important to note", "at its core", "here's the catch", "in today's fast-paced/ever-changing world".
- **Constructions to avoid:** "It's not X, it's Y" as a reveal; "Here's the truth nobody tells you"; opening with "In an era of…"; a sentence that opens on a bare number; the rule-of-three flourish repeated for rhythm; a paragraph of short punchy fragments for drama.
- **Swapping one tired word for another doesn't help.** "Utilise" is no better than "leverage". Reach for the plain word: "use".

## Light touches

- Dry humour is allowed, sparingly, and every instance must be removable without loss.
- Em dashes are fine in moderation; don't let them become a tic.
- Numbers: spell out one to nine, figures for 10 and above, except where a unit or comparison makes figures clearer.

## Evidence

- **Every factual claim cites a source or a claim ID,** including figures that appear only in a chart or diagram.
- **Mark how we know.** Sources are labelled primary (read in the original), secondary (read in a report of it) or textbook (standard reference, cited from knowledge). Prefer primary; say when we couldn't get it.
- **Date anything that changes:** market figures, status, dates promised by projects. Pages that track a moving story carry a review date.
- **Where a company's own notice and press coverage differ, follow the notice,** and say so if the difference matters.
- **Label our own judgement** ("our reading", "this is our assessment") and keep it apart from what sources say.
- **No attribution of attacks** to specific groups or nations unless it is well sourced.
- **Word choices we have settled:** "regulators", not "supervisors"; "classical computer", never "ordinary computer" or "normal computer", for the kind of computer in use today as opposed to a quantum one (define it once per page, as "a classical computer, the kind in use today"); "a faster classical attack" for a better attack on one (AI-assisted cryptanalysis is how one may be found).
- **Point to numbered evidence with a small numbered circle,** not an inline text link such as "(observation 5)". The circle sits straight after the words it supports, before the full stop; several sit side by side (④⑤⑬), and a run is written ④–⑦. Hovering over a circle, tabbing to it or tapping it shows the item as a card, and a second tap or the card's link goes to it in the list. Keep the word in the sentence only where the sentence needs it ("the reports in observation ⑬"). Row titles in tables stay as text links.
  - **Markup:** `[5](#obs-5){.cs-obs aria-label="Observation 5"}`. The `aria-label` gives screen readers the full name. The target is an `li.cs-clue` with `id="obs-5"`; `clue-cards.js` builds the card and the `.cs-obs` rules in `extra.css` draw the circle in both colour schemes.
- **Cite sources with a small grey numbered circle** on every page of the post-quantum guide, in place of "([source](sources.md#rfc-8446))". Write `{src:rfc-8446}` straight after the words the source supports, before the full stop, using the id from the guide's sources file. The build numbers the sources in the order they first appear, adds a "Sources on this page" list at the end, and fails if an id isn't in the sources file (`hooks/source_refs.py`). Tables and figures that the build generates from `pqc.json` and the cheat sheet use the same circles. A /pqc/ page may also cite a source from the blockchain guide's file by its id. Hovering over a circle, tabbing to it or tapping it shows the citation as a card. Grey circles are sources and blue circles are numbered evidence. Name the source in the sentence wherever the reader needs to know who says it ("RFC 8446 gives forward secrecy as its reason"); the circle carries only the link. Don't mix circles and "(source)" links on one page.
- **Code on a page is code we run.** An example shown to readers is a file in the repository that a scheduled check compiles and runs with pinned tools, and the page is built from that file (see `scripts/pqc_dev_site.py` and `.github/workflows/pqc-snippets.yml`). A library is named only with the evidence for it and the date it was checked, alphabetically within its group, and a page with code carries a notice that the code is illustrative and provided as it is.
- **Brand only.** Pages credit Café Security Research; no personal names unless the author opts in.
- Where readers might act with money, say plainly that the page is general security information and not financial advice.

## Page structure

- **Start with the point.** A short lead, one or two sentences, says what the page covers. Long guides put four short key takeaways in a box beside it.
- **Depth goes in "For the curious" boxes,** so the main text stays readable and the detail is still there for specialists.
- **Warnings are sized to their importance.** A compact warning box for one important caution; no stacks of boxes.
- **Guides read in order** with previous and next links, and end each page with a "Check yourself" line saying what the reader should now be able to explain. Under that line, two or three quiz cards let readers test themselves: each is a question that opens, with a click or the keyboard, to show a short answer. Write them as `??? cs-quiz "Question?"` with the answer indented below; they are native details elements, so they work without a script, and they print open. Answers stay short, restate only what the page says, and carry the same source circles. The /proofs/ guide is the model.
- Practical advice puts Google Workspace before Microsoft 365, and notes the month the details were checked.

## Cheat sheets

A cheat sheet is a reference people scan, not prose they read, so it is the one place where rule 7 under Voice gives way. The [post-quantum cheat sheet](site/data/pqc_cheatsheet.json) follows these rules instead:

- **Fragments are fine.** Lead each item with its subject in bold, then the fact: "**Hybrid:** old and new algorithms together; an attacker must break both."
- **One idea per item,** and no item over 32 words (the build counts them). Cut adjectives first, then qualifiers that the linked page carries.
- **Figures as digits and dates in full,** so they can be found by eye: "15 Mar 2027", "1,184 bytes".
- **Every line still has its source,** shown on the web page; the printed sheet points to the page.
- **Words the font can't print are refused by the build.** Use the tick, half and cross marks for status, and "to" or "or more" for arrows and inequalities.
- **Nothing is lost by cutting.** What doesn't fit on the sheet lives on another page of the guide, and the sheet page links to it.
- **The monthly review covers the sheet.** Update its `checked` date and run `scripts/pqc_cheatsheet_pdf.py`; the build fails if the dated data changed and the sheet wasn't revisited, and the pull-request check fails if the PDF is out of date.

## Diagrams, charts and other visuals

Use a picture whenever it explains faster than text: architectures, processes, comparisons and anything dense with data. A diagram is part of the argument, not decoration.

- **Pick the form by the job.**
  - Events over time: a timeline. Change over time: a line chart.
  - Parts of a whole: a single stacked bar, or a pie or donut with no more than five slices. The stacked bar is usually easier to read.
  - Comparing amounts: horizontal bars, sorted.
  - Systems and threats: an architecture or ecosystem diagram, with what sits where, how data or value flows, and where each risk applies (a small threat model).
  - Step-by-step processes: a stepper that shows one step at a time, with Bitcoin and Ethereum, or other cases, in tabs.
  - Many attributes across a few items: a table.
- **Prefer a small interactive demo for anything abstract** (an algorithm, a protocol step, a mathematical idea such as noise, structure or a hash chain). Let the reader change one thing and watch the effect, computed in the page with real values; it explains faster and more convincingly than paragraphs of description. Keep a static fallback inside `<noscript>` that states the result in words.
- **Simplify for intuition, never at the cost of accuracy.** A cryptographer must recognise and agree with what is drawn. Put the extra mathematics in a "For the curious" box beside a simple picture.
- **Use real values in worked examples,** computed twice by independent means and checked by a test.
- **Charts:** every chart has a title, a date and its sources; labels sit on or beside the marks; colour is never the only way to tell series apart; the figures are also available as a table. Check categorical colours for colour-blind readers in both schemes (we use a palette validator).
- **Colour has fixed meanings across the site:** red for elliptic-curve steps and signatures (what the threats aim at), teal for hashes, grey for encoding only, amber for consensus and for "touched on", blue for "covered by a signature" and for links. Use the ink and fill colours below, never raw brand colours for text.
  - **One scoped exception: the framework pages** (`/framework/`) keep the videos' region colours for the AI risk map: red for AI as a weapon, blue for AI as a target, teal for AI as the climate and amber for AI going wrong. There, colour always comes with the region's name, never alone, and the same ink and fill rules apply.
- **Build diagrams in HTML, CSS or SVG,** not images, so they reflow on a phone, follow the colour scheme and can be read by screen readers. Interactive pieces work without a script where possible, and never ask for or store anything secret.

## Light and dark mode

The site follows the reader's system setting, so every page is read in both schemes. Everything must be readable in both.

- **Text:** at least 4.5:1 contrast with what is behind it (3:1 for large text), in light and in dark.
- **Coloured text:** use the "ink" colours (`--cs-ink-teal`, `--cs-ink-blue`, `--cs-ink-amber`, `--cs-ink-red`), which change with the scheme. The brand colours are for shapes: gauges, bars, borders and fills.
- **White text on a coloured fill:** use the darker fills (`--cs-fill-teal`, `--cs-fill-amber`) or navy.
- **Buttons, chips and inputs:** their outline or fill must stand out from the page by 3:1, in both schemes. Material's outline buttons are navy and vanish on the dark page, so they are restyled for dark mode.
- **Tables:** every table has a visible outline. Tables the site renders itself get the same outline and row rules as Markdown tables.
- **Dimming:** dim with `--cs-muted`, never with opacity.
- **Check:** `python3 scripts/check_contrast.py _site` after `mkdocs build`. It tests every page in both schemes and fails the build if anything is unreadable. It also runs on every pull request. Look at new pages in dark mode as well; the check finds unreadable text, not ugly layouts.

## Widths

Nothing should be wider than the text column, on a phone or on a wide screen. Long tables either wrap or turn into stacked cards on a phone; diagrams reflow.

- **Check:** `python3 scripts/check_widths.py _site --pages <section>/` after `mkdocs build`. It loads each page at 390, 1024, 1280, 1440 and 1920 px and lists any table, figure or diagram that sticks out or scrolls sideways. Code blocks are left out.

## Checklist before publishing a page

- Read it twice: once as a specialist (is anything wrong or loose?) and once as a newcomer (is anything opaque?). Anything you wouldn't say to a colleague, rewrite.
- Every factual claim, including any number in a chart or diagram, cites a source or a claim ID.
- No word from the "don't use" list survived.
- British English throughout, with double quotation marks.
- The bad news is paired with what to do about it.
- Dense or complex material has a diagram, chart or table where one would help.
- The page passes the light and dark check and the width check, and you have looked at it in dark mode and on a phone-sized window.
