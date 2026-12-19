# Flodoro user flows

## Homepage and accounts

1. Open `/` to try a mission reveal and see a sample field journal. **Try as guest** goes directly to the timer and retains local progress. **Sign in** and **Create free account** open their dedicated pages when available.
2. Verify a new account using the email link in the same browser. The account can discover a focus style through nine optional questions or go straight to `/app`. The result uses the answers in memory and leaves the timer and rewards as they were.
3. Returning users sign in and go straight to the timer. A restored account session also takes an authenticated homepage visit to `/app`. Verification, recovery, account settings, privacy and public guides keep their own routes.
4. The timer header keeps Focus and Progress centered. Preferences and either Sign in or Account share the same row. The Account menu shows the available membership, settings and sign-out.
5. After completing a guest session, the field journal can show a small invitation to create a free account. It appears at most once per seven days on the device and can be dismissed. Importing guest progress is a separate, explicit decision.

## First visit and mission reveal

1. Land in the lobby with **Reveal mission** as the primary action. Flodoro rolls a work duration from 25 to 55 minutes by default. Settings, collection, and optional breaks are secondary. The user supplies their own real-world task.
2. On **Reveal mission**, create a draft and draw a duration, mission, and scene. Open the sealed card in about half a second. **Skip animation** settles the same draft immediately. Quiet mode, reduced motion, and a disabled reveal setting all open the card instantly.
3. Show the mission and scene in the left region. Order the right setup card as task, range, pause mode, exact rolled time, **Reroll duration**, and **Start focus**. **Choose directly** belongs next to the mission. The user can go back to Ready without starting.
4. **Reroll** draws from the full range again. The result can repeat and the mission and scene stay in place. **Reveal again** replays the same mission, scene, and duration. **Choose directly** lets the user select a mission and scene immediately and saves that preference. With direct choice saved, the Ready button reads **Prepare focus** and opens a draft instantly. Preferences can restore surprise mode or restrict future draws to a preferred environment.
5. **Start focus** starts the displayed duration and state. For a new work session after returning to Ready, the user explicitly prepares another draft.

## Settings before Start

1. Show the saved range and pause mode on entry. Provide labeled minimum and maximum inputs for whole minutes from 1 to 240 and **Use default range** to restore 25–55. Provide clearly named Pausable and Unpausable choices. Explain that either mode can end early.
2. **Save range** validates and saves the bounds. Every integer minute between the inclusive bounds is eligible. A range of 21–24 can return 21, 22, 23, or 24. A range of 37–37 always returns 37. Saving a changed range refreshes and announces the duration of an open draft before the user can start. Selecting the pause mode saves it immediately without drawing again. Cancel or Escape discards unsaved range edits and returns focus to the opener.
3. Keep invalid inputs available for correction and identify the error next to the relevant fields. If both entries contribute to the problem, associate the message with both. Use the previous saved values until a valid save.
4. **Motion** follows the system by default. **Reduce motion** and **Allow motion** explicitly override it. Quiet mode keeps the focus scene still and mutes completion alerts.
5. **Preferences** also offers a preferred break, opt-in completion alerts, ambient audio controls, and a confirmed reset under **Local data**. Choose **Follow environment**, silence, or a soundscape override. Ambient audio starts on interaction during a running timer and pauses with the timer.

## Focus, pause, and early exit

1. Start takes the user to the focus screen. Show the countdown, mission name, scene, session mode, and **End session**. Small details appear at 25%, 50%, and 75% elapsed. Quiet mode keeps the background still. In Pausable mode show **Pause**. In Unpausable mode show an explicit Unpausable label and omit the pause control.
2. **Pause** freezes the countdown and changes the label to **Resume**. A clear Paused status stays visible. **Resume** continues from the stored remainder. Focus stays on the corresponding control and the status changes announce once.
3. **End session** opens a dialog asking whether to end. Focus **Keep session** first. Cancel or Escape restores focus to the trigger and leaves the session running or paused as before. If the timer reaches zero while the dialog is open, close it and show completion.
4. Confirming before zero shows **Session ended** and **Done**. Return to Ready on Done. Keep earned XP and cosmetics and avoid judgemental copy, restart prompts, or partial awards.
5. In Pausable mode, **Reset** asks for confirmation, restores the original duration, and leaves the countdown paused. **Resume** restarts it using the same duration and mode.

## Completion and optional break

1. Expiry shows **Focus complete**, an encouraging message, the XP earned and its formula, and any level or keepsake milestones. The same receipt appears after a reload. The result and actions are immediately available. **Skip animation** settles the celebration, and quiet mode or reduced motion opens the static result.
2. Show the credits earned and the longest eligible break. **Claim your earned break** opens the picker once the balance is at least 15 RC. The user chooses an affordable whole-minute duration between 5 and 15 and confirms the debit. **Save for later** returns to the lobby with the credits intact. **Continue focusing** prepares the next work session without starting it. The user can simply leave. Banked credits are also redeemable from the lobby.
3. Show a distinct Break label, countdown, Pause or Resume, and **End break**. At expiry or after ending, show **Break complete** or **Break ended** with **Done**. Return to Ready without preparing or starting work automatically.
4. The collection shows equipped and earned keepsakes and the thresholds for locked ones. Open it from Ready. Equip an earned keepsake or clear the slot, then return to Ready. The applied selection carries into the next work session.
5. Read the Rest Progress balance on the result or lobby. **Visit Rest Retreat** opens a confirmation once a token is available. **Save for later** returns to the current screen. **Start Rest Retreat** spends one token, starts the Lakeside countdown, and leaves lifetime XP intact. **End break** remains available in the retreat.

## Recovery and edge cases

| Situation | Expected behavior |
| --- | --- |
| Refresh before Start | Restore the revealed duration, mission, and scene. Unsubmitted task text stays in the current page. |
| Running timer is hidden, suspended, or closed | Reconcile from the saved deadline on return. Restore the running state if time remains. Otherwise show the result and award any earned work XP once. |
| Reload while paused | Restore the same remaining time and Paused state. Keep explicit Resume available. |
| Refresh or reopen after a result | Show the unacknowledged result until the user leaves that screen or starts a break from successful focus completion. Display the original award receipt without a second award. |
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
