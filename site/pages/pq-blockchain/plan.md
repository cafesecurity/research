---
title: "What to do, by role"
description: "Practical steps on quantum and elliptic-curve risk for holders, institutional investors, custodians and exchanges, bridge and rollup operators, DeFi teams, issuers, chain developers, wallet builders and those in oversight. With questions to put to a custodian."
---

# 8. What to do, by role

!!! abstract "Key takeaways"
    - Holders: do nothing in a hurry, keep your seed offline, and treat every migration message as a scam.
    - Custodians and exchanges: find balances behind visible keys, stop reusing addresses, and work out how you will sign with the new schemes.
    - Operators of bridges and rollups: rotate signer and upgrade keys, and add delays to large actions.
    - Everyone who relies on a custodian: put the eight questions at the foot of this page to them in writing.
    - What you can do depends on whether you hold keys and whether you can change the rules.

The reasoning behind every item is the same. An attack needs a public key, so keep keys out of sight where the chain allows. The fix needs a new signature, so be ready to adopt it when your chain ships it. And the change itself will be imitated by thieves, so trust only the chain's own channels.

Nothing here asks an ordinary holder to move funds today, and nothing here is financial advice. Many organisations fit several roles, so look at each in turn.

<!--pqb:role-picker-->

## A holder with your own wallet { #self }

<!--pqb:glance-self-->

- **Do nothing in a hurry.** No chain has asked holders to move coins to a new kind of address, and the starkest warning of the week said that holders of under $10 million need take no action and should watch for scams ([source](sources.md#drake-3dec)). Coinbase's head of cryptography put it as a time to work, not to panic ([source](sources.md#lindell-3dec)).
- **On Bitcoin, use a fresh address for each receipt,** and prefer one whose key stays hidden until you spend. [Check which kind yours is](exposed.md#check-an-address).
- **Keep your seed phrase offline.** It may become your proof of ownership later. See [wallets and backups](wallets.md).
- **Keep your wallet software and device up to date,** from the maker's own site.
- **Treat every migration message as a scam** until your wallet's maker and the chain's developers both say otherwise.

## A holder through an exchange, broker or fund { #account }

<!--pqb:glance-account-->

- **You have no keys to manage,** so your part is choosing a provider and asking questions.
- **Ask whether they reuse addresses for customer funds,** and whether they have published a plan. Several large custodians have: Coinbase, for one, says most of the bitcoin it holds for customers is at addresses whose public keys have not been disclosed ([source](sources.md#coinbase-3dec)).
- **Read what a fund says about this risk** in its own documents.

## An institutional investor or corporate treasury { #institution }

<!--pqb:glance-institution-->

- **Put the [questions below](#questions-for-a-custodian) to your custodian in writing,** and keep the answers.
- **Know how concentrated you are** in one custodian, one chain and one bridge.
- **Record the risk** where you record other technology risks, with an owner and a review date.
- **Apply the ordinary migration plan to your own systems.** The keys that approve a transfer on your side are business systems like any other ([the plan](../pqc/plan.md)).

## A custodian or exchange { #custodian }

<!--pqb:glance-custodian-->

- **Find every balance behind a visible key,** largest first, and move it to a fresh address. This is what "bunker mode" means: a new address with every spend, so the key is never on view while funds sit behind it. The researcher who gave that advice on 3 December suggested doing it within eight to twelve weeks, carefully and without rushing ([source](sources.md#drake-3dec)).
- **Know where that works and where it doesn't.** Hiding the key works only for Bitcoin-style addresses that have never been spent from. An Ethereum-style account that has ever sent a transaction has already shown its key, and keeps that key for life, so the only way to hide again is to move the funds to a new account that never sends until it is emptied. On Solana the address is the key, so there is nothing to hide; the protection there is the backup keys the chain plans to offer ([how each kind is exposed](exposed.md#which-addresses-show-their-key)).
- **Stop reusing addresses** for deposits, withdrawals and cold storage.
- **Treat public keys and extended public keys as sensitive data.**
- **Work out now how you will sign with each scheme your chains may choose,** including what you do if it does not work with multi-party signing ([why](beyond.md#multi-party-custody)).
- **Rehearse a rotation.** Know how long it takes to move everything, and what it costs in fees.
- **Tell your customers what you have done.** Silence reads as having no plan.

## A bridge, rollup or oracle operator { #operator }

<!--pqb:glance-operator-->

- **Rotate signer and upgrade keys now,** and keep rotating, since each use shows a key. The same advice of 3 December named this as the short-term measure for bridges and security councils ([source](sources.md#drake-3dec)).
- **Add delay and a way to cancel** on large withdrawals and upgrades, so a forged signature is not final at once.
- **Know which parts of your proof system rest on elliptic curves** ([why](beyond.md#rollups-and-zero-knowledge-proofs)), and publish your plan for them.
- **Plan for the chain at each end** changing its signatures on a different timetable from yours.

## A DeFi or web3 project team { #project }

<!--pqb:glance-project-->

- **List your privileged keys:** admin, upgrade, treasury, governance. Move each behind a smart account or multisig that can change its signature scheme later.
- **Check how votes and permits are signed.** A signed message that stays valid for long is a signature someone could forge later.
- **Write down what you depend on,** chain, bridges, oracles, and read their plans.
- **Protect your front end and build pipeline** as any business would ([the table](beyond.md#the-ordinary-systems-around-a-chain)).

## An issuer of a stablecoin or tokenised asset { #issuer }

<!--pqb:glance-issuer-->

- **Guard mint, freeze and upgrade keys as a custodian would,** and be able to rotate them quickly.
- **Decide how you would act if one chain or bridge you use were at risk:** pause, migrate, or redeem. Decide who is entitled to make that call.
- **Tell holders which chains you consider supported,** and review the list as the chains' plans firm up.

## A chain developer, validator, miner or node operator { #chain }

<!--pqb:glance-chain-->

- **Separate the address format from the signature scheme,** so a scheme can be replaced without redesigning everything.
- **Offer a signature that needs no memory alongside any that keeps count,** and weigh what wallets and custodians can actually run.
- **Publish dates and say which are commitments.**
- **Discuss dormant coins in the open,** alongside the engineering and not after it.
- **Validators and node operators:** follow your client team's guidance, and expect larger blocks and signatures.

## A wallet, hardware or infrastructure builder { #builder }

<!--pqb:glance-builder-->

- **Make the check on your own updates post-quantum,** in new hardware first, since that part often cannot be changed later.
- **Say which of your devices will be able to sign with the new schemes** and which will need replacing.
- **Design backup and restore for keys that keep count** before you ship them.
- **Do not export extended public keys by default** to servers you run.
- **Protect your download and update channels,** because that is where a fake migration would arrive.

## In risk, audit, insurance or regulation { #oversight }

<!--pqb:glance-oversight-->

- **Ask for the inventory first:** which balances sit behind visible keys, and which privileged keys exist.
- **Ask for dates and who owns them.**
- **Ask what happens if a chain's migration is late.**
- **Tell a plan from an announcement** by whether it names schemes, sizes, costs and a test.

## Questions for a custodian { #questions-for-a-custodian data-for="account institution custodian oversight" }

Any custodian or exchange holding your assets should be able to answer these in writing.

1. What share of the assets you hold for us sits at addresses whose public key is visible?
2. Do you reuse addresses for deposits, withdrawals or cold storage, and when will that stop?
3. How do you sign today, and which of the proposed post-quantum signatures will your systems support?
4. If a chain adopts a signature that does not work with your multi-party signing, what will you do?
5. How long would it take you to move all our assets to new addresses, and have you rehearsed it?
6. Who can see our public keys and extended public keys, inside and outside your firm?
7. What protects the systems around the keys: logins, update channels, cloud accounts?
8. How will you tell us that a migration is genuine, so that we can tell it from a fraud?

**Previous:** [7. Around the chain](beyond.md) · **Reference:** [Terms](terms.md) and [sources](sources.md)
{: .cs-page-nav }
