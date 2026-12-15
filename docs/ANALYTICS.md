# Flodoro beta analytics

Flodoro can send a small set of opt-in product events to PostHog. The timer, missions, breaks, XP, and collection work independently of analytics. See [public beta setup](PUBLIC_BETA.md) for configuration.

## Consent and data

- Analytics requires a valid public project token, HTTPS ingestion origin, and a saved affirmative choice for that destination and disclosure version. Previous grants without a matching scope default to off. Declines persist across destination changes. Allow and Decline have equal prominence. Change the choice in **Preferences → Privacy**. **Clear local data** resets the choice along with local progress.
- Each consenting page document generates a random ID in memory for PostHog’s `distinct_id`. Reloads, new tabs, and repeated visits have independent IDs. A new grant after withdrawal generates a fresh ID. Flodoro saves the consent choice and its deployment scope for grants. The scope contains public deployment configuration and is the same for all users of that deployment. The analytics ID stays in memory. There are no analytics cookies, identity profiles, replay, autocapture, or fingerprinting.
- No analytics is buffered before consent. Withdrawal stops new sends in the current tab immediately and attempts to cancel pending requests. Other live tabs pick up the saved choice through the timer store. Requests already received by PostHog remain subject to its retention settings. Sends lost to an outage, browser shutdown, unavailable storage, or a blocker are not retried.
- The payload allowlist accepts numeric timer durations and range bounds, pause policy, outcome, and product catalog IDs. Task descriptions, free-form text, names, emails, focus session IDs, progress history, payment information, and personal location are excluded. Requests omit cookies and the referrer. PostHog receives the client IP for delivery. Events request no person-profile processing or GeoIP enrichment. Confirm the project also discards client IP data and has GeoIP enrichment disabled. [PostHog capture API](https://posthog.com/docs/product-analytics/capture-events) · [PostHog storage controls](https://posthog.com/docs/privacy/data-storage)

## Event contract

Work properties are `selected_duration_minutes`, `duration_range_min`, `duration_range_max`, `range_type` (`default` or `custom`), `pause_policy` (`pausable` or `unpausable`), `mission_id`, and `theme_id` when known. Every work duration is randomized. Unknown catalog IDs from restored data are dropped. All properties refer to the action or accepted transition.

| Event | When it is sent | Properties |
| --- | --- | --- |
| `app_opened` | Once per consenting document. On an undecided document, this happens at grant. | No product properties |
| `mission_revealed` | A new draft and its mission are presented, including direct choice. Skipping or replaying a reveal uses the same draft. | Work properties |
| `mission_rerolled` | The user rerolls a revealed draft. A repeated result still counts as a draw. | Work properties with the resulting duration |
| `focus_session_started` | A revealed work draft is accepted as running. | Work properties |
| `focus_session_paused` | An explicit pause moves a running work session to paused. Reset has its own behavior and emits no pause event. | Work properties |
| `focus_session_resumed` | An explicit resume moves a paused work session to running. | Work properties |
| `focus_session_completed` | A work deadline is reconciled and its terminal result saved. This can happen on return. | Work properties, `session_outcome: completed`, and `special_rest_unlocked: true` when a token was earned |
| `focus_session_ended_early` | A work session is confirmed ended before expiry. | Work properties and `session_outcome: ended_early` |
| `break_started` | A confirmed earned timed break or Special Rest starts. | `selected_duration_minutes`, `theme_id` (`rest-retreat` for Special Rest) |
| `reward_unlocked` | A new cosmetic is earned in the committed completion. One event per new cosmetic. | Completion properties and `reward_id` |
| `upgrade_clicked` | The visitor opens the planned Flodoro+ pricing preview. | No product properties |
| `landing_viewed` | The public landing is reached with consent, once per document. | No product properties |
| `landing_cta_clicked` | The visitor activates a public CTA. | `destination` is `onboarding`, `focus`, or `app` |
| `onboarding_started` | The questionnaire route is reached, once per document. | No product properties |
| `onboarding_skipped` | The visitor uses Skip for now during questions. | No product properties |
| `onboarding_completed` | The visitor confirms the ninth valid answer. | No product properties |
| `focus_profile_viewed` | The local focus profile appears, once per document. | No product properties |
| `first_mission_started` | The first-mission CTA led to an accepted work start. | No product properties |

The timer store calls `onSessionStart` and `onSessionComplete` for accepted transitions under its existing same-origin Web Lock. Refresh or a peer tab showing an already committed result emits no extra terminal or reward event. Draft reveal is captured where the app presents the draw. `onUpgradeClick` fires on the pricing preview trigger. React renders and reveal animations emit no events on their own.

Rest Credit balances, redemption prices, Rest token balances, audio settings, individual questionnaire interactions, answers, and profile labels stay outside the event contract. The questionnaire runs locally. Existing consent gates also apply to all onboarding and retreat events.

## Public tools and acquisition

The public pages read the app’s saved consent without refreshing its timer. The expanded disclosure requires a fresh grant. The transport keeps the same document-scoped ID, no replay, no autocapture, and an allowlist for event properties. A neutral `flexible-focus` identifier covers that public landing. No raw referrer, campaign string, notes, questionnaire answers, or task text is sent.

| Event | When it is sent |
| --- | --- |
| `seo_landing_viewed`, `free_tool_opened`, `article_viewed` | Once per eligible consenting document and event type. A landing with a tool can emit both the landing and tool event. |
| `free_tool_interaction` | An accepted reveal, timer control, calculation, plan generation, successful copy, or print action. |
| `random_duration_revealed` | An accepted whole-minute draw, including in the labeled demo. |
| `standalone_timer_started`, `standalone_timer_completed` | An accepted tool start and an elapsed deadline observed by the running tool. Rehydrating an already completed tool does not send a second completion. |
| `study_schedule_generated`, `schedule_copied` | A valid generated plan and a confirmed clipboard write. |
| `full_flodoro_cta_clicked` | A public CTA activation. The app receives the fixed public source identifier. |
| `first_main_app_session_started` | The first saved work start when existing session history and progression indicate a new browser profile. |

Public properties are `page_slug`, optional `tool_id`, a coarse `acquisition_channel`, and allowlisted actions and timer properties where relevant. The app can attach `source_page_slug` to an open, work start or completion. Links to the app create a new document with its own ID. Use grouped attribution across that boundary. [SEO operations](seo/SEO_OPERATIONS.md)

## Measurement

Use PostHog Trends in total-event mode for action counts. For funnels, select unique analytics IDs and a same-document conversion window. A page document can contain several focus sessions. A reload or switch to another tab splits observation. Consenters may differ from other visitors, and any actions they took before consent are missing. Use these metrics for directional comparisons with the same instrumentation and time window. Include event volumes with the rates.

| Question | Measure | Interpretation |
| --- | --- | --- |
| Do visitors start? | In order, `app_opened` → `focus_session_started`. Report the share of opened analytics IDs that start. | Opted-in page conversion. It cannot establish conversion for all landings or individual visitors. An ID created by a re-grant in the same document has no second `app_opened`. |
| Where do visitors leave onboarding? | Compare `landing_viewed`, `onboarding_started`, `onboarding_completed`, `focus_profile_viewed`, and `first_mission_started` within consenting documents. | Internal navigation retains the document ID. Refreshes start a separate document, and question-level answers and exits are outside the event set. |
| Do they reveal? | `app_opened` → `mission_revealed`, then `mission_revealed` → `focus_session_started`. | Includes direct choice. This measures preparing a draft, with no implication about how long someone watched the animation. |
| How often do they reroll? | Reroll event count divided by reveal count. Also report the share of reveal IDs that subsequently reroll. | The count ratio can exceed 100% because one draft can be rerolled several times. |
| Do they complete? | Report same-document `focus_session_started` → `focus_session_completed`. Compare aggregate completions with starts and show early endings separately. | The funnel can miss completions recovered after reload. Aggregate counts are a volume ratio, with boundary effects when starts and completions fall in different periods. A true session-level completion rate would require linking individual work sessions, which this integration does not do. |
| Do they use custom ranges? | Starts with `range_type: custom` divided by all tracked work starts. | Adoption among tracked starts. Use min and max buckets when comparing enough events. |
| Do they choose unpausable mode? | Starts with `pause_policy: unpausable` divided by all tracked work starts. | Adoption among tracked starts. Comparing outcomes by mode is observational. |
| Do they engage with rewards? | Count `reward_unlocked` by `reward_id`. Review feedback about rewards. | These are earned unlocks. Views and equipment actions are outside the event set. |
| Do they explore Flodoro+? | Count `upgrade_clicked` events and compare with opted-in `app_opened` documents in the same window. | A click expresses interest in the preview. The preview has no checkout or purchase events. |
| Do they return or recommend it? | Retention is unavailable. Ask an optional recommendation question in the feedback form if useful. | Anonymous opens are page documents, not unique people. Self-selected feedback describes respondents. |
| Do they submit feedback? | Count completed form submissions and group them by category in the form provider. | Flodoro neither sees the form’s outcome nor joins responses to product events. |
