---
title: "When public keys are exposed, and when funds are at risk"
description: "When funds on a blockchain become vulnerable to an attack on its signature: which Bitcoin, Ethereum and Solana addresses show their public key and when, how Bitcoin and Ethereum differ (and why address reuse matters on one and not the other), how much bitcoin sits behind visible keys, and a tool that tells you which kind an address is."
---

# 4. When public keys are exposed, and when funds are at risk

!!! abstract "Key takeaways"
    - Funds are at risk only if their public key is visible and someone can derive the private key from it. No one is known to be able to yet.
    - Bitcoin hides the key until you spend, except for Taproot and the earliest coins. Reusing an address gives that up.
    - An Ethereum account's key is public from its first transaction, so reuse changes nothing.
    - About a third of all bitcoin sits behind visible keys, mostly through reuse.

Every attack on a blockchain signature, quantum or classical, starts from a public key. [Step 2](keys.md) showed that an address is usually a hash of the key, and [step 3](threats.md) that hashes hold up against both threats. This page sets out when a public key becomes visible, and so when the funds it guards could be taken.

## When funds are at risk

Funds can be taken by breaking a signature only when three things are true at once.

1. **The public key is visible.** Either it is written on the chain, or it can be read from a signature the owner has published.
2. **Someone can turn that public key into the private key,** with a large quantum computer or a faster classical attack. As of December 2026 nobody is publicly known to be able to do either ([step 3](threats.md#where-things-stand)).
3. **They can do it while the funds are still there.** A key that stays on view gives an attacker unlimited time. A key that appears only while a payment waits to be confirmed gives them minutes. The next section names these two cases.

The first condition is the one holders and custodians control, and it is the subject of the rest of this page. Until the second becomes true, a visible key has cost nobody anything. It is a weakness to fix in good time.

## Long and short exposure

BIP 360, the Bitcoin proposal that deals with this, separates two situations ([source](sources.md#bip-360)).

- **Long exposure** is a public key that sits on the chain while the coins stay put. An attacker has as long as they like.
- **Short exposure** is a public key that appears only when you broadcast a transaction, and matters only until that transaction is confirmed. An attacker would have minutes, which demands a much faster attack.

<!--pqb:flow-window-->

The diagram follows one Bitcoin address of the common hashed kind. Careful habits deal with long exposure. They cannot deal with short exposure, because spending always shows the key. Closing that gap takes a new kind of signature.

## Which addresses show their key

<!--pqb:outputs-->

The Bitcoin rows follow the table in BIP 360. Two points are easy to miss. Taproot, Bitcoin's newest address type, shows its key at rest, where the older hashed types do not. And on Ethereum the protection ends with the first transaction an account sends, because an account never changes its key.

## Bitcoin and Ethereum compared

The two largest chains expose keys in different ways, because they keep their ledgers differently ([step 1](basics.md#coins-and-accounts-two-ways-to-keep-the-ledger)).

<!--pqb:table-compare-->

The Ethereum column applies equally to the chains built like it, including BNB Chain, the rollups and TRON.

### Is reusing an address bad on Bitcoin but fine on Ethereum?

The first half is right, and the second half is misleading.

On Bitcoin, avoiding reuse keeps keys hidden. Bitcoin's own developer guide recommends that each key be used twice only, once to receive and once to spend. Spending reveals the address's key, so any coins still at that address, or sent to it later, sit behind a visible key. A fresh address for each payment costs almost nothing and most wallets arrange it for you, so the advice is simple: don't reuse. Reuse also lets anyone follow your payments and see what you hold, which the guide gives as a separate reason to avoid it ([source](sources.md#btc-devguide)). None of this helps a Taproot address, which shows its key from the start.

On Ethereum, reuse is how an account is meant to work, and avoiding it gains nothing once the account has sent a transaction. The key is public from then on, and each later transaction reveals the same key again, so the thousandth exposes no more than the first. The nearest equivalent of a fresh address is a fresh account, and it protects only funds that sit in it untouched. That can suit long-term holdings kept in an account that only receives. It does nothing for an account in regular use, and emptying it later takes a transaction for each asset, so the key is on view while the remaining assets wait.

So reuse is not safe on Ethereum. The exposure already exists, and for an account in use no change of habit removes it. The lasting fix has to come from the chain, through smart accounts that can move to a new kind of signature ([step 5](status.md#chain-by-chain)).

## By kind of wallet

<!--pqb:table-wallets-->

## Tokens and stablecoins

A token balance has no key of its own. It is exposed exactly as the account holding it is exposed, so tokens in an Ethereum or TRON account that has ever sent a transaction sit behind a visible key. Two further keys stand behind many tokens, the issuer's and a bridge's. Both are used often, so their public keys are almost always on view. [Step 7](beyond.md#stablecoins-and-tokenised-assets) returns to those.

Signed permits and long-lived approvals deserve a mention here too. Both are permissions that outlast the transaction that created them, so review the approvals on an account you care about and remove those you no longer use.

## Check an address

<div id="pqb-classify" class="cs-pqb-classify"></div>

The tool tells you which row of the table an address belongs to. It cannot tell you whether an address has been spent from, because it never contacts a network. The [full check](check.md) takes the history into account, from your answers or an optional lookup, and works through the analysis step by step.

## How much bitcoin is behind visible keys

Glassnode, an analytics firm, counted in May 2026 ([source](sources.md#glassnode-may)).

| | Bitcoin | Share of supply |
| --- | --- | --- |
| Public key visible at rest | 6.04 million | 30.2% |
| of which by design (earliest outputs, bare multisig, Taproot) | 1.92 million | 9.6% |
| of which through reuse and custody habits | 4.12 million | 20.6% |
| Public key not visible | 13.99 million | 69.8% |

About 1.66 million of the reused coins were on exchanges; the same report gives 1.63 million in another place. Glassnode's update of 10 November put the total at 7.12 million, or 35.4%, with reuse accounting for 25.8% of supply ([source](sources.md#glassnode-nov)). BIP 361 says more than 34% had a revealed key on 1 March 2026 ([source](sources.md#bip-361)). The counts differ because the definitions do, so we give the range with its dates.

Two cautions come from Glassnode itself. "Not visible" means only that, and is no promise against every future attack. And the count covers coins at rest, so it says nothing about the minutes after a spend.

The larger share is the fixable one. Coins exposed through reuse become hidden again when they move to a fresh address. Coins exposed by design do not, and about a tenth of all bitcoin (9.6% in May 2026) is in that group, much of it untouched since Bitcoin's first years.

## How much ether is behind visible keys

Two counts have been published, and they measure different things.

- **The largest accounts.** Google's researchers put about 20.5 million ETH in the 1,000 largest accounts whose keys are on view ([source](sources.md#coindesk-google-eth)).
- **Every account that has sent a transaction.** Project Eleven's dashboard counts an account without code as exposed once it has sent one, and on 3 December 2026 flagged about 89 million ETH, or 72.77% of total supply. Its largest entry is Lido's withdrawal vault, a contract, and the report we read does not say how contracts are counted ([source](sources.md#p11-eth-dashboard)).

We have read reports of both, not the paper's Ethereum section or the dashboard itself. Either way the order of size is the point: on Ethereum most ether sits behind a visible key, because any account in use shows its key. Ether leaves these counts only by moving to a fresh account that never sends, or to a smart account that checks a post-quantum signature ([above](#is-reusing-an-address-bad-on-bitcoin-but-fine-on-ethereum)). [Tools and services](tools.md#measuring-exposure) lists the tools behind these counts.

## What this means in practice

- **A fresh address for every receipt** keeps a hashed Bitcoin address hidden until its one spend. This is ordinary good practice, and most wallets do it already.
- **Large balances at reused addresses** are the first thing for an exchange or custodian to fix. This is what "bunker mode" means in the advice given to custodians on 3 December ([source](sources.md#drake-3dec)). The same day, Coinbase's chief executive said that most of the bitcoin it holds for customers already sits at addresses whose public keys have not been disclosed, and that the company would work until the end of 2026 to protect those assets further ([source](sources.md#coinbase-3dec)).
- **Ethereum and Solana accounts can't hide the key this way** ([the comparison above](#bitcoin-and-ethereum-compared)). Lasting protection has to come from the chain: Ethereum plans a gradual move through smart accounts with no cut-off day, and Solana plans backup keys that holders register, with a target of 31 March 2027. Both dates could move ([sources](sources.md#ef-pq-hub)).
- **Nothing here asks an ordinary holder to act today.** The Ethereum Foundation and Solana Foundation both say so, and the advice of 3 December was addressed to custodians and operators ([sources](sources.md#solana-pq)).

## Check yourself

You should now be able to state the three conditions for funds to be at risk, say whether a given address shows its key at rest, and explain why reuse matters on Bitcoin and makes no difference to an Ethereum account that has already sent a transaction.

**Previous:** [3. The two threats](threats.md) · **Next:** [5. Replacement signatures and each chain's plans](status.md)
