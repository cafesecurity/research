---
title: "How a blockchain works"
description: "A blockchain from first principles: a shared ledger, the cryptographic tools that hold it together (hash functions, digital signatures, proofs), the life of one transaction, and which algorithms Bitcoin, Ethereum and Solana use for each job."
---

# 1. How a blockchain works

!!! abstract "Key takeaways"
    - A blockchain is a ledger kept in many copies, where every copy checks every entry by the same rules.
    - Two tools do almost all the work. A digital signature shows that the owner approved a transfer. A hash function links the records so that history cannot be quietly changed.
    - Signatures on every large chain today come from elliptic curves. That one choice is what the rest of this guide is about.
    - A transaction is created, signed, broadcast, included in a block and then confirmed. Its public key becomes visible at the signing step.

## A ledger with no bookkeeper

A bank keeps one ledger and you trust the bank. A blockchain has thousands of computers, called nodes, each holding a full copy of the ledger. When someone asks to move funds, every node checks the request for itself, and the request goes through only if it passes the same checks everywhere.

That raises three questions, and each has a cryptographic answer.

| Question | Answer | Tool |
| --- | --- | --- |
| Who is allowed to move these funds? | Whoever can sign with the right key | Digital signature |
| How do we know the record has not been altered? | Every block carries a fingerprint of the one before | Hash function |
| When copies disagree, which one counts? | The one with the most work, or the most votes, behind it | Hashing, or more signatures |

## The two tools

**A hash function** turns any data into a short fixed-length fingerprint. The same data always gives the same fingerprint, the smallest change gives a completely different one, and nobody can work backwards from a fingerprint to the data. SHA-256 and Keccak-256 are the two you will meet most.

**A digital signature** uses a pair of keys. The private key is a secret number. The public key is worked out from it and can be shown to anyone. Signing a message with the private key produces a signature that anyone can check using the public key, and that nobody can produce without the private key. On blockchains, the message is "move these funds there".

The link between the two keys is the important part. Going from private key to public key is quick. Going back is meant to be impossible in practice. Every large blockchain builds that one-way step from the same kind of mathematics, an elliptic curve, and [step 2](keys.md) shows it at work.

??? note "For the curious: what one-way means here"
    Nothing is proved to be one-way. A function counts as one-way when the best known method of reversing it would take longer than anyone could run it. For a 256-bit elliptic curve the best published method needs about 2^128 steps, and for SHA-256 finding an input for a given fingerprint needs about 2^256. Both threats in this guide are ways those numbers could shrink.

A third tool is newer. **A proof** lets one computer convince the others that a long calculation was done correctly without their repeating it. Ethereum's rollups depend on these, and [step 7](beyond.md) covers them.

## The life of one transaction

<!--pqb:flow-tx-->

Two moments in this sequence matter later. At step 2 the public key stops being private, because nobody can check a signature without it. Between steps 3 and 5 the transaction is public and not yet settled.

## Blocks, and why history is hard to change

Transactions are grouped into blocks. Each block includes the hash of the block before it, so altering an old transaction would change that block's hash, and with it every block since. To make an altered history stick, an attacker would have to rebuild all of those blocks faster than the rest of the network extends the real ones.

How the network agrees on the next block differs.

- **Bitcoin uses proof of work.** Miners compete to find a block whose SHA-256 hash falls below a target, which takes an enormous number of attempts. A new block arrives about every ten minutes ([source](sources.md#btc-devguide)).
- **Ethereum uses proof of stake.** Validators lock up ether and vote on each block by signing. A block arrives every twelve seconds ([source](sources.md#eth-tx)).

So Bitcoin's agreement rests on hashing, and Ethereum's on a second layer of signatures. That difference returns in [step 5](status.md).

## Two ways to keep the books

- **Bitcoin tracks coins.** The ledger is a set of unspent coins, each locked to an owner. A transaction spends whole coins and creates new ones.
- **Ethereum tracks accounts.** The ledger is a table of accounts and balances, as a bank's is. A transaction debits one account and credits another, or runs a program.

The distinction decides when a public key becomes visible, which is the subject of [step 4](exposed.md).

## Which algorithm does which job

<!--pqb:table-algos-->

Read down the first row. Whatever else differs, every chain signs transactions with an elliptic curve.

## Check yourself

You should now be able to say what a signature proves, what a hash is for, and at which point in a transaction's life the public key becomes visible.

**Next:** [2. Keys, addresses and transactions](keys.md)
