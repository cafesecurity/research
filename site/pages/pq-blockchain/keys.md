---
title: "Keys, addresses and transactions"
description: "How a seed phrase becomes a private key, a public key and an address; what a Bitcoin and an Ethereum transaction contain; how tokens such as ERC-20 work and whose keys control them; and how Solana, TRON and other chains compare."
---

# 2. Keys, addresses and transactions

!!! abstract "Key takeaways"
    - A wallet turns a seed phrase into private keys, each private key into a public key, and each public key into an address. Every step is one-way.
    - Only one of those steps uses an elliptic curve: private key to public key. The others are hash functions.
    - An address is usually a hash of the public key, so the key itself can stay hidden until you spend. Taproot is the exception: its address contains a key. How long a key stays hidden differs between Bitcoin and Ethereum.
    - A signature covers the transaction's amounts and destinations, so nobody can alter them in transit. An Ethereum transaction has no sender field: the sender is worked out from the signature.
    - A token balance is a line in a contract's table. It is guarded by your account key, and often by the issuer's keys as well.

## From seed phrase to address

<!--pqb:flow-seed-->

Each arrow can be followed forwards in a fraction of a second and, as far as anyone has shown, cannot be followed backwards. That is why you can publish an address safely, and why losing the seed phrase loses everything derived from it ([sources](sources.md#bip-32)).

The labels are the point of the diagram. Four of the steps are hash functions. One, from private key to public key, is an elliptic-curve step, and it is the step both threats in this guide aim at. The address sits one hash beyond it, which is why an address alone gives an attacker nothing to work on.

## Step by step, with a real key

Here is every step for one private key, on four kinds of address. Choose an address type, then step through. Red steps use the elliptic curve, teal steps are hashes, and grey steps only change how the result is written.

!!! danger "This example key is public"
    The private key below is printed on a public web page, so anyone can spend from the addresses it produces. Never send anything to them, and never create a real key on a website.

<!--pqb:addr-->

Notice two things. The same private key gives a Bitcoin address and an Ethereum address, because both chains use the same curve. And only the Taproot address puts a curve point on view: every other route hides the key behind a hash until you spend.

## Try it with toy numbers

<div id="pqb-toy" class="cs-pqb-tool"></div>

??? note "For the curious: what the curve step does"
    A curve here is the set of points (x, y) satisfying an equation such as y² = x³ + 7, with all arithmetic done modulo a large prime. There is a rule for adding two points that gives a third. The public key is a fixed starting point G added to itself k times, where k is the private key, written kG. Computing kG takes a few hundred additions by repeated doubling. Recovering k from kG is the elliptic-curve discrete logarithm problem. For secp256k1, the curve Bitcoin and Ethereum use, the group has about 2^256 points and the best published method needs about 2^128 additions.

## What a signature does

Signing combines your private key with the transaction to produce a short value. Anyone holding your public key can check that the value fits that transaction and no other. They learn nothing useful about the private key, as far as is known, and they cannot reuse the signature on a different transaction.

Checking needs the public key. So a chain can hide your public key behind a hash only until you sign something. After that it is on the record.

## What is in a transaction, and what is signed

A transaction is a short list of fields. The signature covers most of them, and an ID hash covers them in a slightly different selection. The difference matters: it decides what an attacker would have to forge, and where your public key appears.

<!--pqb:txs-->

## Bitcoin in detail

Bitcoin's ledger is a set of coins, called unspent outputs. Each has an amount and a lock. Most locks say "this may be spent by whoever shows a public key matching this hash, and a signature made with it".

- **Signatures.** ECDSA from the start, and Schnorr since the Taproot upgrade of 2021, both on the secp256k1 curve ([source](sources.md#btc-bips)).
- **Address types.** The lock comes in several forms, which you can tell apart by how the address begins. Most hold a hash of the key. Taproot holds a key directly. [Step 4](exposed.md#which-addresses-show-their-key) lists them all.
- **Change.** A transaction spends whole coins, so wallets send the remainder to a fresh address of your own. This is why a well-behaved Bitcoin wallet uses each key once.
- **Shared wallets.** A lock can demand signatures from several keys, such as two of three. The keys appear on the chain when the wallet first spends.

## Ethereum in detail

Ethereum's ledger is a table of accounts. An ordinary account has a balance, a counter and one key pair, and keeps that key pair for life ([source](sources.md#eth-accounts)).

- **Signatures.** ECDSA on secp256k1, the same curve as Bitcoin. The transaction does not carry the sender's public key, because Ethereum's form of signature lets anyone compute it. The effect is the same: after one transaction, the key is known.
- **Contracts.** An account can also be a program. A contract has no private key. It does whatever its code says when called.
- **Smart accounts.** A wallet can itself be a contract that decides what counts as approval: several signers, a daily limit, or a different kind of signature altogether. Since May 2025 an ordinary account can also hand its control to contract code ([source](sources.md#eth-eips)). This is the route by which Ethereum accounts are expected to adopt new signatures.
- **Validators.** The computers that agree Ethereum's blocks sign their votes with a different scheme, BLS, on a different curve. That is a separate use of elliptic curves with a separate fix.

## Tokens: ERC-20 and its relatives

A token is a contract that keeps its own table of balances. "You own 500 USDC" means that the USDC contract's table has 500 beside your account's address. Sending tokens is an Ethereum transaction, signed by your account key, that asks the contract to change two lines of its table ([source](sources.md#eth-eips)).

So a token is guarded by more than one key.

<!--pqb:cards-token-->

Two features of tokens matter for this guide.

- **Approvals.** You can let another address, usually a trading or lending contract, move your tokens up to a limit. The approval stays in force until you remove it.
- **Signed permits.** Many tokens accept an approval that you sign without sending a transaction, for someone else to submit later. A permit is a signature that is valid on its own until its deadline, which makes it one more thing a forger could aim at.

Non-fungible tokens, the ERC-721 kind, work the same way with a table of owners in place of balances. Stablecoins are tokens whose issuer can usually create and freeze balances. A wrapped or bridged asset, such as bitcoin represented on Ethereum, is a token whose backing is held by a bridge or a custodian.

## Other chains, briefly

- **Chains built like Ethereum.** BNB Chain, Avalanche's C-Chain, Polygon and the rollups use the same accounts, signatures and token standards. TRON, which carries about a third of all stablecoins, uses the same account design with addresses written differently ([sources](sources.md#tron-accounts)).
- **Chains built like Bitcoin.** Litecoin, Bitcoin Cash and Dogecoin use coins, locks and the same curve.
- **Solana and other Ed25519 chains.** These sign with a different elliptic curve, and the address is the public key itself, with no hash in between ([source](sources.md#solana-accounts)). Solana's tokens live in a shared token program, and can likewise have an authority that mints or freezes.

We will give these chains fuller pages of their own if readers find them useful.

## Check yourself

You should now be able to say which step from seed to address uses an elliptic curve, which address type shows a key before any spend, what a signature covers, why spending reveals a public key, and whose keys stand behind a stablecoin balance.

**Previous:** [1. How a blockchain works](basics.md) · **Next:** [3. The two threats](threats.md)
