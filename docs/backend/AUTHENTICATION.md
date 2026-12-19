# Optional account authentication

| Route | Behavior |
| --- | --- |
| `/login` | Email and password with password manager support and a visibility control |
| `/signup` | Verified email signup and a 12-character minimum password |
| `/forgot-password` | Recovery email request with the same success message regardless of account existence |
| `/auth/callback` | Consumes the provider authorization code once. Opens optional onboarding for a verified new signup or the reset page for recovery |
| `/onboarding` | Offers a focus-style questionnaire only to the signed-in account that has just verified its signup |
| `/reset-password` | Password update following a successful recovery exchange |
| `/account` | Email, display-name update, actual membership, and sign-out |

The browser SDK uses PKCE and restoration with refresh token rotation from the provider. The request starts on a supported origin and the recipient opens the email on the same origin and browser profile. A new request can replace an older PKCE verifier. The callback removes query parameters and fragments from the browser address before React mounts. Destination paths are fixed inside the app. A successful recovery exchange enables password update in the current page lifecycle. Refreshing the recovery screen requires requesting a new link. A normal login or confirmation does not enable that screen.

The UI listens for session changes and prompts users to sign in again when a restored session expires. The SDK manages session persistence and refresh. Database requests use the caller's verified JWT. Sign-out revokes the browser session while retaining local progress. The app maps provider failures to fixed, readable messages without exposing internal responses. [Supabase PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow) · [Supabase passwords](https://supabase.com/docs/guides/auth/passwords)

Email verification remains required. Production uses Resend for confirmation and recovery emails. Signup can be closed independently of sign-in through the frontend and provider gates.

New signup onboarding is tracked by account on this browser. Verification unlocks the optional introduction. The browser stores only its stage or outcome, and questionnaire answers stay in memory. Returning sign-ins go directly to the timer. The homepage checks the SDK for a restored session only when it finds an existing local session marker. Public guides and tools load independently.

## Privacy

Supabase receives account email, credentials for authentication and the display name a user saves. The signed-in timer syncs session metadata and progress as described in [Cloud sync](CLOUD_SYNC.md). Guest data and task text stay on the device unless a guest explicitly imports historical progress. Public pages render without Auth. The homepage journal uses fictional sample data with no storage or account requests. The application does not send account data or questionnaire answers to analytics. Hosted verification and recovery email also involve the configured SMTP provider.
