"""The "production" side of the worked example on research.cafesecurity.com/proofs/application/.

In a real service this would be the code that runs, written in whatever language the team uses.
The rule it implements is proved in Ledger.lean; scripts/check_lean_examples.py runs both on the
same inputs and checks that they agree (differential testing). Amounts are whole pence.

Licence: MIT. Café Security Research.
"""


def transfer(payer: int, payee: int, amt: int):
    """Move amt pence from payer to payee. Returns the new balances, or None if refused."""
    if amt <= 0:
        return None
    if amt > payer:
        return None
    return (payer - amt, payee + amt)
