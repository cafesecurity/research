---
title: "Is my coin at risk? A worked check for bitcoin, ether and tokens"
description: "An interactive check that works out whether bitcoin, ether or an ERC-20 token such as USDT, USDC or WBTC sits behind a visible public key, step by step, with the reasons. Works offline from your answers; an optional lookup reads an address's history from a public service. Never asks for a seed phrase or private key."
---

# Is my coin at risk?

!!! abstract "Key takeaways"
    - Coins are at risk from an attack on signatures only if their public key is visible. Nobody is publicly known to be able to exploit one yet.
    - Whether a key is visible depends on the address type and its history. This page works through both and shows each step.
    - Tokens also depend on their issuer's keys, which you can't change.

This page applies the three conditions of [step 4](exposed.md#when-funds-are-at-risk) to one holding. Say what you hold, paste the address if you like, and answer up to two questions about its history. The result gives a verdict first (exposed, no exposure found, or can't tell yet), then each condition, what to do and the assumptions behind it.

<div id="pqb-check" class="cs-chk">
<p><strong>This check needs JavaScript.</strong> Without it, the table in <a href="exposed.md#which-addresses-show-their-key">step 4</a> gives the same answer by hand.</p>
</div>

## What it does with an address

The page reads an address in your browser and sends it nowhere. It checks the address's form and its checksum, so a typo is caught before anything else happens: Base58Check for Bitcoin addresses beginning 1 or 3 and TRON addresses beginning T, bech32 or bech32m for those beginning bc1, and the mixed-case EIP-55 checksum for Ethereum-style addresses. Solana addresses carry no checksum, so only their form is checked. The page explains what it found when the input is something else, such as a test-network address, a name like an ENS name, a Lightning invoice or an address with "bitcoin:" in front. Anything that looks like a seed phrase, numbered or not, or a private key is wiped from the box.

The **Look up this address** button is optional. If you press it, your browser asks a public service for the address's history:

- **Bitcoin addresses** go to mempool.space, an open-source block explorer ([source](sources.md#mempool-api)).
- **Ethereum addresses** go to PublicNode, a free Ethereum node service run by Allnodes ([source](sources.md#publicnode)). The page asks it how many transactions the account has sent, whether the address holds contract code, and the account's balance of ether, USDT, USDC and WBTC.

That service sees the address together with your internet address. Café Security Research never receives the address: the site runs no code on a server, and the page stores nothing and keeps the address out of its own web address. If you would rather keep an address to yourself, answer the questions instead, or check it on a block explorer you already trust.

## How the analysis works

The analysis follows the reasoning of [step 4](exposed.md), in the same order each time.

1. **What the address is.** Its type decides what the chain shows before any use: a Bitcoin address is usually a hash of the public key, a Taproot address is the key itself, and an Ethereum account address is a hash that the account's first signature gives away ([step 2](keys.md)).
2. **What has happened at it.** A Bitcoin address shows its key once it has been spent from. An Ethereum account shows its key once it has sent a transaction, and a signed message shows it to whoever receives the message.
3. **The three conditions.** A visible key; someone able to derive the private key from it; time to do so while the funds remain.
4. **A verdict and what to do.** The verdict says how sure it is: certain when it follows from the address type, checked when it comes from the lookup, and based on your answers otherwise. For a token, the result also names the keys of the issuer that the token depends on.

## Tokens: whose keys you depend on

A token on Ethereum, such as USDT or USDC, is a balance recorded by a contract. Your account's key controls your balance. The contract's own administrative keys control the token itself, and for most tokens those keys can issue new tokens, pause transfers, block an address or replace the contract's code. The check names these keys for three tokens.

- **USDC.** Circle's design document gives separate addresses the powers to upgrade the contract, assign roles, mint, pause and block addresses, and says that Circle controls all of them ([source](sources.md#circle-fiattoken)).
- **USDT.** The verified source of Tether's Ethereum contract reserves to one owner address the powers to issue, redeem, pause, block, destroy the tokens held by a blocked address, and move the token to a replacement contract ([source](sources.md#tether-contract)).
- **WBTC.** Each token is backed by bitcoin in multi-signature cold storage, held since 2024 by BitGo and BiT Global, and only approved merchants can mint or burn it ([source](sources.md#wbtc-docs)). WBTC therefore depends on three sets of keys: your account's, the contract's and the custodians'.

Moving tokens to a fresh account protects the first set and does nothing for the others. An issuer that publishes how it will move its administrative keys to new signatures removes most of that remaining doubt.

## Limits

- **It checks one address.** A wallet holds many. Check the ones holding most of the value, or ask your wallet which addresses hold funds.
- **The Ethereum lookup covers three tokens.** Balances of other tokens are not read, and the analysis assumes the account holds something.
- **An Ethereum-style address written all in lower or upper case has no checksum to check,** and nor does a Solana address. Copy addresses rather than typing them.
- **It describes today.** Its second condition, that nobody is publicly known to be able to derive a private key from a public one, reflects the position in December 2026 ([step 3](threats.md#where-things-stand)). If that changes, the verdicts here become warnings to act on.

This page gives general security information, not financial advice. Nothing on it asks you to move coins, and no blockchain has asked holders to move coins to a "quantum-safe" address. Treat any message that says so as a scam.
