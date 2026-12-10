---
title: "Tools and services: trackers, wallets, custody and audits"
description: "The public tools that measure quantum exposure on Bitcoin and Ethereum, the post-quantum wallets and accounts that can already be tried, and the custody, insurance and audit services on offer, with what each does and its limits. Checked 10 December 2026."
---

# Tools and services: trackers, wallets, custody and audits

!!! abstract "Key takeaways"
    - Free tools measure exposure, and each counts it differently.
    - On Ethereum, a smart account can already require a post-quantum signature.
    - Early tools have had serious flaws. Treat them as experiments.
    - A "quantum-safe" wallet is also what a scammer would offer.

*Checked 10 December 2026. Products in this field change month by month, so check the date before relying on a row.*

This page lists the public tools, wallets and services that deal with quantum risk to blockchains, says what each does and where its limits lie, and links to the steps of this guide that explain the ideas behind them. We have not tested any of them, and a listing here is not a recommendation.

!!! warning cs-compact "Install only from the maker"
    A wallet sold as "quantum-safe" is exactly what a fake migration would offer. Find the maker's address yourself, not from a message or an advert, and never type a seed phrase into a web page.

## Measuring exposure { #measuring-exposure }

[Step 4](exposed.md) set out when a public key is on view. Several free tools now apply that test to real addresses. In our reading they share the method and differ in what they count, so two of them can give different totals for the same chain without either being wrong.

<!--pqb:table-trackers-->

Our own [address check](check.md) works through the same reasoning for one address, step by step, and sends nothing to us. Glassnode's counts of exposed bitcoin are in [step 4](exposed.md#how-much-bitcoin-is-behind-visible-keys).

Project Eleven has also counted the chains' own plans. On 25 September 2026 it found that 10 of the 20 largest layer-1 chains had published a way to move transaction or account signatures to post-quantum cryptography, between them proposing at least six different signature schemes ([source](sources.md#p11-strongpoint)). [Step 5](status.md#chain-by-chain) follows the largest of those plans.

## Wallets and accounts { #wallets-and-accounts }

A chain's own signature changes only when its developers change it, and neither Bitcoin nor Ethereum has set a date ([step 5](status.md#chain-by-chain)). Ethereum offers a way round this, one account at a time. A smart account is a contract, and its own code decides which signature it accepts, so it can require a post-quantum one now. Checking a lattice-based signature in contract code is expensive, and two proposed additions to Ethereum, EIP-8051 for ML-DSA and EIP-8052 for Falcon, would build those checks into the chain so that smart accounts could call them cheaply ([source](sources.md#eip-8051-8052)). Most of the products below rest on that idea.

<!--pqb:table-pqwallets-->

A smart account protects funds only if no elliptic-curve key can still act for it. An ordinary Ethereum account that hands its behaviour to contract code under EIP-7702 keeps its original private key, and that key retains full control of the account ([source](sources.md#eth-7702)). An account set up that way is only as safe as the key it started with. A new account whose only key is post-quantum does not have this gap.

Solana's own answer is different: backup keys that holders register, with a target of 31 March 2027 ([source](sources.md#solana-pq)).

The Winternitz vault is worth remembering. The signature scheme was sound, but the library it was built on left out one step, and a researcher at the Solana Foundation showed that a single published signature was then enough to forge another ([source](sources.md#winternitz-flaw)). In our view the lesson is general. New cryptographic code is where mistakes are likeliest, so an independent audit of the exact version matters more than the name of the algorithm.

??? note "For the curious: PQ1's signature is a variant, not the standard"
    PQ1 signs with what its maker calls SPHINCS+C10, a hash-based signature ([source](sources.md#pq1)). SPHINCS+C is a published variant of SPHINCS+ that makes signatures smaller: the signer adds a counter to the message, found by trial, so that its hash falls into a set of values that can be signed more compactly. Its authors presented it at the IEEE Symposium on Security and Privacy in 2023 ([source](sources.md#sphincs-c)). NIST standardised SPHINCS+ itself, as SLH-DSA ([source](sources.md#fips-205)). The variant is peer reviewed, but it is not the standardised scheme, which matters when a product is described as "standard".

## Custody, insurance and audits { #custody-insurance-and-audits }

<!--pqb:table-pqservices-->

Fireblocks and Coinbase have published their own positions on custody, which [step 7](beyond.md#multi-party-computation) covers, including why threshold (MPC) signing is the hard part.

## Research and benchmarks { #research-and-benchmarks }

- **Google's paper of March 2026,** written by Google researchers with Justin Drake and Dan Boneh among the co-authors, moved the estimates of the machine needed ([source](sources.md#google-ecc-2026)). It also counted what is exposed on Ethereum ([source](sources.md#google-ecc-paper)). [Step 7](beyond.md#stablecoins-and-tokenised-assets) gives its count of contracts behind exposed admin keys, and [step 4](exposed.md#how-much-ether-is-behind-visible-keys) its figure for large accounts.
- **Project Eleven's 2026 report** puts Q-Day, the day a quantum computer can derive these keys, as early as 2030, and more likely than not by 2033 ([source](sources.md#p11-report)). It is one company's forecast, and the company builds products for this risk. [Step 3](threats.md#where-things-stand) sets out the range of views.
- **The Q-Day Prize.** In April 2026 Project Eleven paid 1 BTC to Giancarlo Lelli for deriving a 15-bit elliptic-curve private key from its public key on a quantum computer open to the public over the internet, which it called the largest public demonstration of this attack so far ([source](sources.md#p11-qday)). A 15-bit key has 32,767 possibilities, which a classical computer, the kind in use today, tries in a moment; Bitcoin's keys are 256-bit. Our reading is that the result shows the method running on real hardware, not a machine anywhere near the size needed.
- **OpenZeppelin's practical guide** summarises the paper's count of contracts and gives general advice for teams ([source](sources.md#oz-quantum)).

## How to judge a new tool { #how-to-judge-a-new-tool }

This is our assessment, drawn from steps 4 to 7. Five questions sort most claims.

1. **Which signature, and is it a standard?** NIST has published ML-DSA and SLH-DSA, and FN-DSA, based on Falcon, is still being written ([source](sources.md#fips-206)). A variant or a new scheme can be sound, but the maker should say which it uses.
2. **Can an elliptic-curve key still act for the account?** If it can, the account is only as safe as that key.
3. **Has the exact version been audited independently, and is the report public?** The Winternitz flaw sat in two versions of one library.
4. **What happens when your chain chooses?** Ethereum is leaning towards a hash-based account signature ([source](sources.md#zk-419)), so an account built on Falcon today may need to move again.
5. **Where did it come from?** From the maker's own site, found by you. A tool that asks for a seed phrase in a web page is a scam, whatever it calls itself.

This page is general security information, not financial advice, and it takes no view on whether anyone should hold these assets.

<p class="cs-pqc-talk" markdown="1">Need help assessing your post-quantum readiness? [Talk to us at Café Security](https://cafesecurity.com/?topic=pqc#contact).</p>

## Check yourself

You should now be able to say which of these tools measure exposure and which change it, why a smart account can use a post-quantum signature before its chain does, and what to ask before trusting a wallet that calls itself quantum-safe.

**Previous:** [8. What to do, by role](plan.md) · **Reference:** [Terms](terms.md) and [sources](sources.md)
{: .cs-page-nav }
