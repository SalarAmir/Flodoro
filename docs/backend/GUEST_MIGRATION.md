# Guest migration

After signing in, a user with guest progress can review completed time, XP, missions, keepsakes and both rest balances. The browser sends the snapshot only after **Import my progress**. **Not now** retains the guest workspace and leaves the option available. A current guest session can finish before import.

The browser uses the existing decoded timer snapshot. A stable device import UUID is stored locally before sending. The account must have no previous run or completed progression. A prior import receipt or nonempty account prevents a second baseline. Database uniqueness records one successful import per account and device identifier. Overlapping copies require later reconciliation.

The transaction stores validated lifetime session and minute totals separately from retained dated history. It preserves the submitted remaining Rest Credits and Special Retreat balances. History contains at most the 50 retained entries, with validated IDs, planned minutes, outcome and original known end times. Missing starts, active durations and missing sessions stay unknown. Legacy rows use source `legacy`.

The import covers progress and history. The account can configure its own synced duration range, pause mode and preferred environment. Its device-specific settings continue to use the current browser.

A lost response can be retried with the stored operation UUID. Confirmed imports leave the local copy intact. A different browser or cleared storage can create a new device UUID. Edited and copied historical files are inherently hard to identify. These self-reported balances confer no premium access.
