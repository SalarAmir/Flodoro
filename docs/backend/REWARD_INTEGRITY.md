# Reward integrity

The cloud migration adds `focus_sessions`, `progression`, `user_keepsakes`, `reward_transactions`, and `guest_imports`. A private operation table records accepted writes. RLS permits authenticated clients to read their own rows. Writes go through the scoped `cloud_session` RPC. The RPC derives ownership from `auth.uid()`.

An account progression row lock serializes changes. Completion advances an existing running session only after its server deadline. Completion, ledger entries, balances, keepsakes, and the final receipt commit together. Ledger uniqueness covers each reward type and session. A pending browser retry therefore cannot duplicate awards.

| Action | Authoritative result |
| --- | --- |
| Complete focus | Add one session and its planned minutes. XP derives from 10 per completed session plus one per completed focus minute. Earn one Rest Credit and one Special Retreat point per completed focus minute. |
| Earn a keepsake | Existing thresholds at 1, 3 and 7 completed sessions and 100 and 250 XP. |
| Reach 100 Special Retreat points | Unlock one token and carry forward the remainder. |
| Redeem timed rest | Spend three Rest Credits per minute for a 5–15 minute whole-minute break. The deduction and start share a transaction. |
| Redeem Special Retreat | Spend one token on a 20-minute retreat. |
| End early | Record an early ending. The reward ledger and previously spent rest balances stay intact. |

Elapsed time is measured by the timer. Human activity is outside that measurement. Imports use a separate self-reported receipt. Entitlements remain server-owned. A private Plus check and typed UI helper provide an access-check pattern for later protected features.

[Supabase database functions](https://supabase.com/docs/guides/database/functions) · [PostgreSQL row locks](https://www.postgresql.org/docs/current/explicit-locking.html)
