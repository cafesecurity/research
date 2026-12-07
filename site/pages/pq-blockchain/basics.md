---
title: "How a blockchain works"
description: "A blockchain from first principles: a shared ledger, the cryptographic tools that hold it together (hash functions, digital signatures, proofs), the life of one transaction, and which algorithms Bitcoin, Ethereum and Solana use for each job."
---

# 1. How a blockchain works

!!! abstract "Key takeaways"
    - A blockchain is a ledger that every node checks for itself.
    - Hashes chain the blocks together; signatures authorise payments.
    - The signatures use elliptic curves, the target of both threats.
    - Your public key goes on view when you sign.

This page builds a blockchain up from nothing: the two cryptographic tools it relies on, what a block contains, how blocks are chained together, and the life of one payment. The demonstrations run in your browser and touch no real keys.

## A ledger with no bookkeeper

A bank keeps one ledger and you trust the bank. A blockchain has thousands of computers, called nodes, each holding a full copy of the ledger. When someone asks to move funds, every node checks the request for itself, and the request goes through only if it passes the same checks everywhere.

That raises three questions, and each has a cryptographic answer.

| Question | Answer | Tool |
| --- | --- | --- |
| Who is allowed to move these funds? | Whoever can sign with the right key | Digital signature |
| How do we know the record has not been altered? | Every block carries a fingerprint of the one before | Hash function |
| When copies disagree, which one counts? | The one with the most work, or the most votes, behind it | Hashing, or more signatures |

## The two main tools

### Hash functions

**A hash function** turns any data into a short fixed-length fingerprint. The same data always gives the same fingerprint, the smallest change gives a completely different one, and the only known way to get from a fingerprint back to the data is to keep guessing. SHA-256 and Keccak-256 are the two you will meet most. Try it:

<!--pqb:hash-demo-->

### Digital signatures

**A digital signature** uses a pair of keys. The private key is a secret number. The public key is worked out from it and can be shown to anyone. Signing a message with the private key produces a signature that anyone can check using the public key, and that nobody can produce without the private key. On blockchains, the message is "move these funds there".

<!--pqb:sign-->

Nothing is encrypted here. The transaction stays readable by everyone; the signature only proves who approved it and that nothing in it has changed since.

The link between the two keys is the important part. Going from private key to public key is quick. Going back is, as far as anyone has published, impractical. Every large blockchain builds that one-way step from the same kind of mathematics, an elliptic curve, and [step 2](keys.md) shows it at work, from private key to address.

??? note "For the curious: what one-way means here"
    A one-way function is quick to compute and, in practice, impossible to undo. Blockchains use two kinds.

    - **Hashing.** SHA-256 turns any input into its fingerprint in a fraction of a second. Given only the fingerprint, the one known way to find an input that produces it is to keep guessing.
    - **The step from private key to public key.** Multiplying a point on an elliptic curve by a secret number is quick. Working the number back out from the result is a hard problem with its own name, the elliptic-curve discrete logarithm.

    The strength of each is counted as the number of steps reversal would take, written as a power of two, and each extra power doubles the work. Finding an input for a given SHA-256 fingerprint takes about 2^256 guesses. Recovering a private key from a public key on a 256-bit curve takes about 2^128 steps with the best published method. Both are treated as out of reach for anyone.

    There is a caveat. These functions count as one-way because decades of public effort have found no faster way to reverse them, and nobody has proved that no faster way exists. Both threats in this guide are ways those numbers could shrink: a quantum computer running Shor's algorithm would make the curve step easy to undo, and a better method on classical computers could cut the 2^128 without one ([step 3](threats.md)).

A third tool is newer. **A proof** lets one computer convince the others that a long calculation was done correctly without their repeating it. Ethereum's rollups depend on these, and [step 7](beyond.md) covers them.

## What is inside a block

A block has two parts: a short header, and the list of transactions. The header is what gets hashed and chained; the transactions are tied to it by a single fingerprint. Switch between the two chains:

<!--pqb:blocks-->

## A chain of blocks

Each block's header carries the hash of the block before. This is what makes history hard to change: alter anything in an old block and its hash changes, so the next block's "previous" field no longer matches, and so on to the end of the chain. The demonstration below uses real SHA-256 in your browser, with a much easier target than Bitcoin's.

<!--pqb:chain-demo-->

To keep the demonstration readable, each block here is a few lines of text and is hashed once. Bitcoin hashes an 80-byte binary header twice with SHA-256, and its target is set so that the whole network finds a block about every ten minutes. The idea of tampering and re-mining follows Anders Brownworth's well-known demo ([credits](sources.md#demo-credits)).

## How one fingerprint covers every transaction

A block can hold thousands of transactions, yet its header has room for one 32-byte fingerprint of them. The fingerprint is built as a tree, called a Merkle tree after its inventor, Ralph Merkle: hash each transaction, then hash the results in pairs, and keep going until one hash is left. That last hash, the root, goes in the header.

<!--pqb:merkle-demo-->

The tree has a second use. To show that one transaction is in a block, you need only the hashes along its branch, not the whole block. Lightweight wallets, which do not download every block, rely on this. Bitcoin builds its tree from transaction IDs with double SHA-256; the demo hashes the text once, which shows the same idea ([source](sources.md#btc-reference)). Ethereum uses a different kind of tree for the same purpose.

## The life of one transaction

Step through a payment on each chain. The steps are the same; what happens inside them differs.

<!--pqb:life-->

Two moments in this sequence matter later. At the signing step the public key stops being private, because nobody can check a signature without it. Between broadcast and inclusion the transaction is public and not yet settled.

## How the network agrees

Altering an old transaction would change that block's hash, and with it every block since. To make an altered history stick, an attacker would have to rebuild all of those blocks faster than the rest of the network extends the real ones. How the network agrees on the next block differs.

- **Bitcoin uses proof of work.** Miners compete to find a header whose hash falls below a target, which takes an enormous number of attempts. A new block arrives about every ten minutes ([source](sources.md#btc-devguide)).
- **Ethereum uses proof of stake.** Validators lock up ether and vote on each block by signing. A block arrives every twelve seconds ([source](sources.md#eth-blocks)).

So Bitcoin's agreement rests on hashing, and Ethereum's on a second layer of signatures. That difference returns in [step 5](status.md).

## Coins and accounts: two ways to keep the ledger

- **Bitcoin tracks coins.** The ledger is a set of unspent coins, each locked to an owner. A transaction spends whole coins and creates new ones.
- **Ethereum tracks accounts.** The ledger is a table of accounts and balances, as a bank's is. A transaction debits one account and credits another, or runs a program.

The distinction decides when a public key becomes visible, which is the subject of [step 4](exposed.md).

## Which algorithm does which job

<!--pqb:table-algos-->

Look at the first row: whatever else differs, every chain signs transactions with an elliptic curve.

## Check yourself

You should now be able to say what a signature proves, what a hash is for, what a block header holds, why editing an old block breaks the chain, and at which point in a transaction's life the public key becomes visible.

**Next:** [2. Keys, addresses and transactions](keys.md)
