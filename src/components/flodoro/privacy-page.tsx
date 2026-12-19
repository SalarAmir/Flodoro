import { RouteLink } from "./route-link"

export function PrivacyPage() {
  return (
    <main id="main-content" className="content-shell public-document">
      <RouteLink href="/">Flodoro home</RouteLink>
      <h1>Flodoro privacy</h1>
      <h2>Guest mode and your browser</h2>
      <p>
        You can use Flodoro without an account. Your task text, guest sessions,
        rewards, sound settings, and privacy choices stay in this browser. Clear
        guest progress in Preferences → Local data.
      </p>
      <h2>Optional accounts</h2>
      <p>
        Where accounts are available, Supabase stores your email, optional
        display name, timer configuration, session history, wallet balances,
        keepsakes, and membership to sync your progress. Task text, device
        preferences, and guest data stay in this browser unless you choose to
        import guest progress. Supabase and its configured mail provider handle
        verification and password recovery email.
      </p>
      <p>
        New accounts can try the optional Focus Style questionnaire. Answers
        stay on the current page. This browser stores the account’s onboarding
        status.
      </p>
      <h2>Export or delete an account</h2>
      <p>
        Account settings lets you download your cloud data as JSON or
        permanently delete your account. Deletion requires confirming with your
        password. Stop or finish any active account session first. Deletion
        removes your live account records and leaves guest progress on this
        browser. Provider backups and operational logs can retain copies until
        their configured retention periods expire.
      </p>
      <h2>Hosting and optional analytics</h2>
      <p>
        Netlify serves this site and receives ordinary connection information.
        When analytics is configured and you opt in, PostHog receives page and
        timer events, including selected durations, modes, and missions. It sees
        connection information such as your IP address. Flodoro does not send
        account identifiers, task text, or questionnaire answers in analytics
        events. Change your choice under Preferences → Privacy.
      </p>
      <h2>Feedback</h2>
      <p>
        If a feedback link is available, it opens a form hosted by a separate
        provider. That provider receives what you choose to submit. Flodoro adds
        no account or progress data to the link.
      </p>
      <RouteLink primary href="/app">
        Open the focus timer
      </RouteLink>
    </main>
  )
}
