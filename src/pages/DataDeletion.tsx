import { Link } from '../lib/links'
import { ContactLink, LegalPage, List, Section } from '../components/layout/LegalPage'

// The data deletion instructions Facebook asks every app with Facebook Login for (Meta app settings, Basic).
// Whoever reads the contact inbox carries out these steps; keep the page in line with what the team actually does.
export default function DataDeletion() {
  return (
    <LegalPage title="Delete your data" updated="29 November 2026">
      <p>
        You can delete your Red Drop account and your data at any time, however you signed up: with an
        email or phone and password, or with Google, Facebook or Telegram.
      </p>

      <Section title="Delete it yourself">
        <p>
          Log in, open Profile, then Account settings, and tap <strong>Delete my account</strong> at the bottom. Enter your
          password (accounts made with Google, Facebook or Telegram have none), type DELETE, and confirm. It happens at
          once, and you are logged out everywhere.
        </p>
      </Section>

      <Section title="Or ask us">
        <p>
          If you cannot log in any more, write to <ContactLink subject="Delete my Red Drop account" /> with the subject
          "Delete my Red Drop account". Say which account it is: the email or phone number on it, or that you log in with
          Google, Facebook or Telegram and the name on the account. We check that the account is yours, delete it within
          30 days, and write back when it is done.
        </p>
      </Section>

      <Section title="What is deleted">
        <List>
          <li>Your account: name, email or phone, and password.</li>
          <li>Your links to Google, Facebook and Telegram.</li>
          <li>Your donor profile: blood type, age, weight, location and availability.</li>
          <li>Your notifications, and the phone and staff ID you gave when joining an organization.</li>
          <li>Hospital slips you uploaded with your requests.</li>
        </List>
        <p>Before that, anything under way is ended the usual way:</p>
        <List>
          <li>Requests you posted that are still open are cancelled, and donors on the way are told.</li>
          <li>If you were going to donate for a request, you are taken off it.</li>
          <li>A walk-in you started is cancelled, and you leave your organization.</li>
        </List>
        <p>
          The only admin of an organization must first make another member an admin. A platform admin account is removed
          by the Red Drop team.
        </p>
      </Section>

      <Section title="What is kept without your name">
        <p>
          Blood requests you posted, and donations a hospital or blood bank confirmed, are part of those hospitals'
          records. They are kept, and show "Deleted user" instead of your name. Your email or phone is not kept.
        </p>
      </Section>

      <Section title="If you used Facebook">
        <p>
          You can also remove Red Drop on Facebook: Settings and privacy, Settings, Apps and websites, then Remove next to
          Red Drop. That stops Facebook sharing anything new with Red Drop. To delete what Red Drop already has, use Delete
          my account as described above.
        </p>
      </Section>

      <Section title="Things you can do right now">
        <List>
          <li>Stop Telegram alerts: disconnect Telegram in Profile, or send /unlink to the bot.</li>
          <li>Stop being alerted at all: turn availability off in Profile.</li>
          <li>Change your name, email or phone in Profile, Account settings.</li>
        </List>
        <p>
          The{' '}
          <Link to="/privacy" className="font-bold text-brand underline">
            privacy policy
          </Link>{' '}
          explains what Red Drop keeps and why.
        </p>
      </Section>
    </LegalPage>
  )
}
