# Flodoro product brief

Flodoro is a cozy pocket adventure built around one focus session at a time. It gives the user something worth opening, a quiet place to do their work, and a satisfying point at which to leave.

## Audience and goals

The primary audience is people who find it hard to start or sustain attention, including people with ADHD. Typical uses include studying, writing, or getting through a task the user has been putting off. Flodoro supports a task the user has already chosen.

| Goal | What the beta should demonstrate |
| --- | --- |
| Make starting inviting | A first-time visitor can reveal a mission, understand the time commitment, and start without instruction or setup. |
| Make focusing feel calm | The timer is legible at a glance. The scene changes only at a few milestones and essential controls remain easy to find. Quiet mode keeps the scene still. |
| Give completion a sense of closure | The result recognizes the session, shows the earned progress, and makes finishing for now the primary action. |
| Give users control over novelty | Users can reroll the duration or bypass surprise and choose a mission and scene directly. |

## Core loop

**Reveal a mission → review the random duration and pause mode → start → focus → see the result → finish or choose a break.**

- **Anticipation.** A short, optional reveal presents a mission, a scene, and the rolled duration. The user can take as much time as they need before starting.
- **Agency.** Users can reroll the time, choose a mission or scene, and decide whether to allow pauses. A saved direct-choice preference makes the predictable path easy to repeat.
- **Mastery.** A completed focus session adds XP, Rest Credits, and Special Rest Progress. Credits buy ordinary timed breaks, and a Special Rest token opens a themed retreat at the user's request. Users can step away anytime.
- **Discovery.** The small catalog supplies varied settings, occasional completion flourishes, and milestone keepsakes. Rewards are permanent and earned at known thresholds.

## Visual and interaction direction

- Use warm illustrated scenes, restrained texture, and a crisp modern interface. Enchanted Forest, Moonlit Observatory, and Cloud Workshop share the same layout and controls. An earned retreat adds a lakeside setting for breaks.
- Use the existing Figtree typography as the baseline. Give the timer tabular numerals and strong visual priority. Put text and controls on contrast-tested semantic surfaces that hold up against every scene in both light and dark.
- Spend motion on the reveal and completion. Use short, interruptible transitions with a static equivalent. Motion follows system settings by default. Completion alerts are opt-in.
- Use one prominent action per state. Use plain labels such as **Start focus**, **Pause**, and **End session**. Keep fiction in mission names and artwork. On small screens, put the duration, mode, and next action ahead of decorative art.
- Show level and collection progress on the ready and result screens. Keep the focus screen to the countdown, status, and session controls. A break is an explicit choice and never starts automatically.

## Product guardrails

- No mandatory onboarding, accounts, or email collection. Progress is local to the browser profile on this device.
- No streaks, loss of earned progress, expiring rewards, daily quotas, or prompts designed to extend use. Use neutral copy for stopping early.
- Each completed focus session earns 10 XP plus 1 XP per completed timer minute. The base award gives shorter sessions meaningful progress. The app never restricts the user's ability to stop.
- Public beta feedback and the Focus Style questionnaire are optional and account-free. Questionnaire answers stay with the configured form provider and have no effect on the app. Deployments may enable opt-in product measurement to assess the core loop. [Analytics and privacy rules](ANALYTICS.md)

See [MVP scope](MVP_SCOPE.md) for behavior and release criteria and [user flows](USER_FLOWS.md) for interaction and recovery.
