---
title: "What is exposed, and when"
description: "Which kinds of Bitcoin, Ethereum and Solana address show their public key, the difference between coins at rest and coins in flight, how much bitcoin sits behind visible keys, and a tool that tells you which kind an address is."
---

# 4. What is exposed, and when

!!! abstract "Key takeaways"
    - A coin is exposed when its public key can be seen. Keys that sit on the chain for years matter far more than keys seen for the minutes a transaction takes.
    - On Bitcoin, most address types hide the key until you spend. Taproot and the earliest outputs do not.
    - On Ethereum an account's key is visible from its first transaction, for good. On Solana the address is the key.
    - About a third of all bitcoin sits behind visible keys, and most of that is through address reuse, which is fixable.
    - The checker on this page tells you which kind an address is. It never asks for a seed phrase, and nor should anything else.

Every attack on a blockchain signature, quantum or otherwise, starts from a public key. So the first question about any coin is whether its public key can be seen, and for how long. [Step 2](keys.md) showed that an address is usually a hash of the key, and [step 3](threats.md) that hashes hold up against both threats. This page is about when the key comes out from behind the hash.

## At rest and in flight

BIP 360, the Bitcoin proposal that deals with this, separates two situations ([source](sources.md#bip-360)).

- **Long exposure** is a public key that sits on the chain while the coins stay put. An attacker has as long as they like.
- **Short exposure** is a public key that appears only when you broadcast a transaction, and matters only until that transaction is confirmed. An attacker would have minutes, which needs a much faster machine.

<!--pqb:flow-window-->

The diagram follows one Bitcoin address of the common hashed kind. Careful habits deal with the first. They cannot deal with the second, because spending always shows the key. Closing that gap takes a new kind of signature.

## Which addresses show their key

<!--pqb:outputs-->

The Bitcoin rows follow the table in BIP 360. Two points are easy to miss. Taproot, Bitcoin's newest address type, shows its key at rest, where the older hashed types do not. And on Ethereum the protection ends with the first transaction an account ever sends, because an account never changes its key.

## By kind of wallet

<!--pqb:table-wallets-->

## Tokens and stablecoins

A token balance has no key of its own. It is exposed exactly as the account holding it is exposed, so tokens in an Ethereum or TRON account that has ever sent a transaction sit behind a visible key. Two further keys stand behind many tokens, the issuer's and a bridge's, and both belong to busy accounts whose keys are certainly visible. [Step 7](beyond.md#stablecoins-and-tokenised-assets) returns to those.

Signed permits and long-lived approvals deserve a mention here too. Both are permissions that outlast the transaction that created them, so review the approvals on an account you care about and remove those you no longer use.

## Check an address

<div id="pqb-classify" class="cs-pqb-classify"></div>

The tool tells you which row of the table an address belongs to. It cannot tell you whether an address has been spent from, because it never contacts a network. A block explorer will show that.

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

The larger share is the fixable one. Coins exposed through reuse become hidden again when they move to a fresh address. Coins exposed by design do not, and around a tenth of all bitcoin is in that group, much of it untouched since Bitcoin's first years.

## What follows

- **A fresh address for every receipt** keeps a hashed Bitcoin address hidden until its one spend. This is ordinary good practice, and most wallets do it already.
- **Large balances at reused addresses** are the first thing for an exchange or custodian to fix. This is what "bunker mode" means in the advice given to custodians on 3 December ([source](sources.md#drake-3dec)). The same day, Coinbase's chief executive said that most of the bitcoin it holds for customers already sits at addresses whose public keys have not been disclosed, and that the company would work until the end of 2026 to protect those assets further ([source](sources.md#coinbase-3dec)).
- **Ethereum and Solana accounts can't hide the key this way.** An Ethereum-style account that has never sent a transaction is still hidden, which is the most a holder can arrange; once it sends, it is exposed for good. Lasting protection has to come from the chain: Ethereum plans a gradual move through smart accounts with no cut-off day, and Solana plans backup keys that holders register, with a target of 31 March 2027. Both are targets and could move ([sources](sources.md#ef-pq-hub)).
- **Nothing here asks an ordinary holder to act today.** The Ethereum Foundation and Solana Foundation both say so, and the advice of 3 December was addressed to custodians and operators ([sources](sources.md#solana-pq)).

## Check yourself

You should now be able to say whether a given address shows its key at rest, why reuse matters on Bitcoin, and why an Ethereum account cannot hide its key again once it has sent.

**Previous:** [3. The two threats](threats.md) · **Next:** [5. The fixes, and where each chain stands](status.md)
