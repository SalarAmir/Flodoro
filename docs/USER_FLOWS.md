# Flodoro user flows

## First visit and mission reveal

1. Land in the lobby with **Reveal** as the primary action. Flodoro rolls a work duration from 25 to 55 minutes by default. Settings, collection, and optional breaks are secondary. The user supplies their own real-world task.
2. On **Reveal mission**, create a draft and draw a duration, mission, and scene. Present the result in a short reveal. **Skip reveal** settles the same draft immediately. With reduced motion, present the settled draft immediately.
3. Show the mission, scene, exact work duration, pause mode, and **Start focus**. Place **Reroll duration** and **Choose directly** near the values they affect. The user can go back to Ready without starting.
4. **Reroll duration** updates the minutes only. **Choose directly** lets the user select a mission and scene immediately and saves that preference. With direct choice saved, the Ready button reads **Prepare focus** and opens a draft without a surprise animation. Return to surprise mode in settings.
5. **Start focus** starts the displayed duration and state. For a new work session after returning to Ready, the user explicitly prepares another draft.

## Settings before Start

1. Show the saved range and pause mode on entry. Provide labeled minimum and maximum inputs in minutes, a hint about five-minute increments and the two-candidate minimum, and **Use default range** to restore 25–55. Provide clearly named Pausable and Unpausable choices. Explain that either mode can end early.
2. **Save range** validates and saves the bounds. Eligible durations are multiples of five inside the inclusive bounds. For example, 12–24 offers 15 or 20, while 16–22 is rejected because it offers only 20. Saving a changed range refreshes and announces the duration of an open draft before the user can start. Selecting the pause mode saves it immediately without drawing again. Cancel or Escape discards unsaved range edits and returns focus to the opener.
3. Keep invalid inputs available for correction and identify the error next to the relevant fields. If both entries contribute to the problem, associate the message with both. Use the previous saved values until a valid save.
4. The separate **Reduce motion** preference can take effect immediately. System reduced motion always applies, including when the in-app preference is off.

## Focus, pause, and early exit

1. Start takes the user to the focus screen. Show the countdown, mission name, static scene, session mode, and **End session**. In Pausable mode show **Pause**. In Unpausable mode show an explicit Unpausable label and omit the pause control.
2. **Pause** freezes the countdown and changes the label to **Resume**. A clear Paused status stays visible. **Resume** continues from the stored remainder. Focus stays on the corresponding control and the status changes announce once.
3. **End session** opens a dialog asking whether to end. Focus **Keep session** first. Cancel or Escape restores focus to the trigger and leaves the session running or paused as before. If the timer reaches zero while the dialog is open, close it and show completion.
4. Confirming before zero shows **Session ended** and **Done**. Return to Ready on Done. Keep earned XP and cosmetics and avoid judgemental copy, restart prompts, or partial awards.
5. In Pausable mode, **Reset** asks for confirmation, restores the original duration, and leaves the countdown paused. **Resume** restarts it using the same duration and mode.

## Completion and optional break

1. Expiry shows **Focus complete**, the XP earned, current level progress, and any newly unlocked keepsake. Motion is brief and optional. The result and actions are immediately available. Save the reward as part of completion, so leaving or reloading before tapping a button preserves it.
2. **Done** returns to the lobby. The user can also simply leave. Selecting a **5-, 10-, or 15-minute break** starts it and acknowledges the focus result. The same breaks are available from the lobby without completing a focus session.
3. Show a distinct Break label, countdown, Pause or Resume, and **End break**. At expiry or after ending, show **Break complete** or **Break ended** with **Done**. Return to Ready without preparing or starting work automatically.
4. The collection shows equipped and earned keepsakes and the thresholds for locked ones. Open it from Ready. Equip an earned keepsake or clear the slot, then return to Ready. The applied selection carries into the next work session.

## Recovery and edge cases

| Situation | Expected behavior |
| --- | --- |
| Refresh before Start | Discard the draft and return to Ready with saved preferences. Starting another draft requires a fresh draw. |
| Running timer is hidden, suspended, or closed | Reconcile from the saved deadline on return. Restore the running state if time remains. Otherwise show the result and award any earned work XP once. |
| Reload while paused | Restore the same remaining time and Paused state. Keep explicit Resume available. |
| Refresh or reopen after a result | Show the unacknowledged result until the user chooses Done or starts a break from successful focus completion. Do not award XP again. |
| Double-click Start or compete across tabs | Commit a single active session. A stale tab adopts the committed state. A stale draft after a range change gets a newly displayed duration and requires another Start action. |
| Another tab pauses, resumes, or ends | Refresh to the shared state. Stale actions cannot change a terminal result. Announce the changed state without interrupting unrelated input. |
| Storage is unavailable or cannot be written safely | Keep the timer usable in this tab and show that new changes are temporary. If a save failed after previous successful writes, explain that the last saved state may return on reload. |
| The optional feedback destination is unavailable | The focus loop and saved progress remain usable. Feedback is opened only by the user's choice, with no session data in the link. |

## Keyboard and status behavior

- Use native controls or Base UI equivalents in a logical focus order. Provide visible focus, text labels, and clear short status announcements. Avoid single-letter shortcuts inherited from the starter.
- Keep focus stable during rerolls and in-place state changes. On transitions into a new main view, focus its heading or primary region. On dialog dismissal, restore the opener if it is still present.
- Announce rolled duration changes, pause, resume, early end, and completion. Use one announcement mechanism per state change and keep the updating digits out of the live region.
- Support controls with keyboard and touch. Keep reveal skipping and settings reachable without dragging, hovering, sound, or animation.

See [MVP scope](MVP_SCOPE.md) for exact timer, reward, and persistence rules.
