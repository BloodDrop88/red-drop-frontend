import { Link } from '../lib/links'
import { ContactLink, LegalPage, List, Section } from '../components/layout/LegalPage'

// Plain-language privacy policy. Google's and Facebook's login settings link here, so it must stay public and true:
// change it whenever Red Drop starts collecting something new or uses a new service.
export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="29 November 2026">
      <p>
        Red Drop helps people in Phnom Penh who need blood find nearby donors, and lets hospitals confirm donations. It
        is a final-year student project (FYP 401). This page explains what Red Drop keeps about you, who can see it, and
        how to have it deleted. Questions go to <ContactLink subject="Red Drop privacy" />.
      </p>

      <Section title="What Red Drop keeps">
        <List>
          <li>
            <strong>Your account:</strong> your name, your email or phone number, and your password. The password is
            stored only as a one-way hash, so nobody can read it, including us.
          </li>
          <li>
            <strong>If you log in with Google, Facebook or Telegram:</strong> that account's id, and the name it shares
            with us. Google also shares your email address, and Telegram your username. Red Drop does not ask Facebook
            for your email. We never get your password there, your contacts or your posts.
          </li>
          <li>
            <strong>If you are a donor:</strong> your blood type, age and weight if you give them, whether you are
            available, your donation history, and your location. Your location is taken from your browser only when you
            tap Use my current location, and is used to tell you about requests within 10 km.
          </li>
          <li>
            <strong>If you ask for blood:</strong> the request (blood type, urgency, units, hospital, notes) and the
            hospital document you upload.
          </li>
          <li>
            <strong>If you work at a hospital or blood bank:</strong> your join request (phone, staff ID, position), or
            the organization you register (name, address, phone, location and its document).
          </li>
          <li>
            <strong>If you connect Telegram:</strong> your Telegram chat id and username, so the Red Drop bot can send you
            alerts.
          </li>
          <li>The messages Red Drop sends you, in your notification list.</li>
        </List>
      </Section>

      <Section title="How it is used">
        <p>
          Only to run Red Drop: to alert compatible donors near a hospital, to let donors respond, to confirm donations,
          and to let Red Drop's admins check requests and organizations. Red Drop shows no ads, sells nothing about you,
          and uses no analytics or tracking.
        </p>
      </Section>

      <Section title="Who can see what">
        <List>
          <li>
            People who asked for blood see a responding donor's name and blood type, never their phone number or email.
          </li>
          <li>Other users see only the first name of a person who asked for blood, or the hospital's name.</li>
          <li>
            Staff at a hospital or blood bank see the name and blood type of donors coming to them. The organization's
            admins see join requests, with the phone, staff ID and position given.
          </li>
          <li>
            Uploaded documents are seen only by the person who uploaded them (or their organization) and Red Drop's
            admins, through links that stop working after 10 minutes.
          </li>
          <li>Red Drop's admins can see account details (name, email or phone) to review requests and help people.</li>
        </List>
      </Section>

      <Section title="Services Red Drop uses">
        <List>
          <li>Supabase stores the database, and Render runs the server, both in Singapore.</li>
          <li>Cloudflare Pages serves this website.</li>
          <li>Cloudinary stores uploaded documents, privately.</li>
          <li>Telegram delivers alerts, if you connect it.</li>
          <li>Google, Facebook and Telegram confirm who you are, only if you choose to log in with them.</li>
          <li>
            Your browser loads the map from OpenStreetMap and the font from Google Fonts, so those services see your IP
            address.
          </li>
        </List>
      </Section>

      <Section title="In your browser">
        <p>
          Red Drop saves your login and your light or dark choice in your browser's storage, and sets no cookies of its
          own, and loads no Google, Facebook or Telegram scripts: logging in with them happens on their own websites.
        </p>
      </Section>

      <Section title="How long it is kept">
        <p>
          As long as you have an account. You can delete it at any time in Profile, Account settings, Delete my account.
          What that removes is on{' '}
          <Link to="/data-deletion" className="font-bold text-brand underline">
            Delete your data
          </Link>
          .
        </p>
      </Section>

      <Section title="What you can change yourself">
        <List>
          <li>Your name, email or phone, and password, in Profile, Account settings.</li>
          <li>Your donor details and availability, in Profile.</li>
          <li>Telegram alerts: disconnect in Profile, or send /unlink to the bot.</li>
          <li>Leaving an organization, on the Organization page.</li>
        </List>
        <p>
          To get a copy of your data, write to <ContactLink subject="My Red Drop data" />.
        </p>
      </Section>

      <Section title="Keeping it safe">
        <p>
          Everything travels over HTTPS. Passwords are hashed, documents are private files, and every rule about who may
          see what is checked on Red Drop's server, not only in the website.
        </p>
      </Section>

      <Section title="Changes">
        <p>If this policy changes, the new version is posted here with a new date at the top.</p>
      </Section>
    </LegalPage>
  )
}
