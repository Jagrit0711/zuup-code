import { SiteLayout } from "@/components/site/SiteLayout";
import { usePageMeta } from "@/hooks/usePageMeta";
import { SITE_NAME, ORG_LEGAL_NAME, LEGAL_LAST_UPDATED_HUMAN, PRIVACY_EMAIL, GRIEVANCE_EMAIL, CONTACT_PHONE_HREF, CONTACT_PHONE } from "@/content/site";

const Privacy = () => {
  usePageMeta({ title: "Privacy Policy" });

  return (
    <SiteLayout>
      <main className="max-w-3xl mx-auto px-6 py-16 relative z-10">
        <header className="mb-12">
          <h1 className="text-4xl font-bold mb-4">{SITE_NAME} — Privacy Policy</h1>
          <p className="text-zinc-400">
            Last updated: {LEGAL_LAST_UPDATED_HUMAN}
          </p>
        </header>

        <article className="prose prose-invert max-w-none space-y-10">
          <section>
            <h2>1. Information We Collect</h2>
            <p>
              We collect only the information necessary to provide our services. This includes:
            </p>
            <ul>
              <li><strong>Account data:</strong> Email, name, and authentication tokens when you sign in via Zuup Auth (Google, GitHub, or email).</li>
              <li><strong>Usage data:</strong> Code you write, run, and share in the editor; project metadata; and interaction logs to improve performance.</li>
              <li><strong>Technical data:</strong> IP address, browser type, device info, and request timestamps for security and abuse prevention.</li>
            </ul>
            <p>
              We do <strong>not</strong> collect sensitive personal data (health, biometrics, precise location, political or religious views) unless you voluntarily include it in your code or projects.
            </p>
          </section>

          <section>
            <h2>2. How We Use Your Information</h2>
            <ul>
              <li>Provide, maintain, and improve the code editor, compiler, and collaboration features.</li>
              <li>Authenticate you and keep your account secure.</li>
              <li>Enforce our Terms of Service and prevent abuse, spam, and illegal activity.</li>
              <li>Communicate service updates, security notices, and (with consent) product announcements.</li>
              <li>Comply with legal obligations (e.g., lawful government requests, court orders).</li>
            </ul>
            <p>
              We do <strong>not</strong> sell your personal data to third parties under any circumstances.
            </p>
          </section>

          <section>
            <h2>3. Data Sharing &amp; Processors</h2>
            <p>We share data only with trusted subprocessors who are contractually bound to protect it:</p>
            <ul>
              <li><strong>Cloudflare Workers / Pages</strong> — hosting, edge compute, DDoS protection.</li>
              <li><strong>Supabase (PostgreSQL)</strong> — authenticated user data, projects, and preferences.</li>
              <li><strong>GitHub OAuth</strong> — authentication and repository access (only with your explicit consent).</li>
              <li><strong>Google OAuth</strong> — authentication (only with your explicit consent).</li>
            </ul>
            <p>All subprocessors process data under EU Standard Contractual Clauses or equivalent safeguards.</p>
          </section>

          <section>
            <h2>4. Data Retention</h2>
            <p>
              We retain your personal data only as long as necessary to fulfill the purposes outlined in this
              Privacy Policy, unless a longer retention period is required or permitted by law (such as
              India's DPDP Act 2023, US CCPA/CPRA, or other applicable regulations).
            </p>
            <p>
              When your data is no longer needed, it will be securely deleted or anonymized.
            </p>
          </section>

          <section>
            <h2>5. User Rights &amp; Data Deletion</h2>
            <p>
              You have the following rights over your personal data on Zuup. To exercise any of these
              rights, please email <a href={`mailto:support@zuup.dev`}>support@zuup.dev</a>.
            </p>

            <h3>Account Deletion</h3>
            <p>
              To close your account and delete your personal data, email <a href={`mailto:support@zuup.dev`}>support@zuup.dev</a>.
              Your account and associated data will be deleted within 30 days of closure. After account
              deletion, your data will be permanently removed from our active systems and backups, to
              the extent permitted by law. You may also request data deletion under:
            </p>

            <ul className="list-disc pl-6 mt-2 space-y-2 text-muted-foreground font-medium">
              <li>
                <strong>India (DPDP Act 2023):</strong> As a Data Fiduciary operated from India, you
                have the right to access, correct, erase, and port your data; withdraw consent; and
                file a grievance with our Grievance Officer at support@zuup.dev.
              </li>
              <li>
                <strong>US (CCPA/CPRA):</strong> California residents have the right to know, delete,
                opt-out of sale/share, and non-discrimination. We do not "sell" or "share" personal
                information as defined by the CCPA.
              </li>
            </ul>

            <h3>Data Download &amp; Portability</h3>
            <p>
              You may request a copy of the personal data we hold about you in a structured, commonly
              used format (e.g., JSON, CSV). To do so, email <a href={`mailto:support@zuup.dev`}>support@zuup.dev</a>
              with your request. We will provide your data within 30 days.
            </p>

            <ul className="list-disc pl-6 mt-2 space-y-2 text-muted-foreground font-medium">
              <li>
                <strong>India (DPDP Act 2023):</strong> Right to data portability — receive your
                personal data in a structured, commonly used format and transfer it to another data
                fiduciary.
              </li>
              <li>
                <strong>US (CCPA/CPRA):</strong> Right to access — obtain the personal information
                we have collected about you.
              </li>
            </ul>
          </section>

          <section>
            <h2>6. International Data Transfers</h2>
            <p>
              Zuup is operated from India. Your data may be processed on servers located in the
              United States, European Union, and Asia-Pacific region. When data is transferred
              outside India, we ensure adequate protections such as:
            </p>

            <ul className="list-disc pl-6 mt-2 space-y-2 text-muted-foreground font-medium">
              <li>
                <strong>India (DPDP Act 2023):</strong> We are a Data Fiduciary. You have the right
                to access, correct, erase, and port your data; withdraw consent; nominate a digital
                heir; and file a grievance.
              </li>
              <li>
                <strong>US (CCPA/CPRA):</strong> California residents have the right to know, delete,
                opt-out of sale/share, and non-discrimination.
              </li>
              <li>
                <strong>EU/UK (GDPR):</strong> Lawful bases include contract performance, legitimate
                interest, and consent. You may exercise rights via the contact details below.
              </li>
            </ul>
          </section>

          <section>
            <h2>7. Security</h2>
            <p>
              All our systems (Dashboard, Mail, Auth) are built on top-tier infrastructure like
              Cloudflare and Supabase to ensure your data is encrypted and secure. We don't track
              you across the web, and we only collect what we absolutely need to run the community
              effectively.
            </p>
          </section>

          <section>
            <h2>8. Changes to This Policy</h2>
            <p>
              We will post material changes on this page and update the "Last updated" date.
              Continued use after changes constitutes acceptance.
            </p>
          </section>

          <section>
            <h2>9. Contact &amp; Grievance Officer</h2>
            <address className="not-italic">
              <p>
                <strong>Data Protection / Grievance Officer:</strong> {ORG_LEGAL_NAME}</p>
              <p>
                Email: <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a> (privacy) ·
                <a href={`mailto:${GRIEVANCE_EMAIL}`}>{GRIEVANCE_EMAIL}</a> (grievances)
              </p>
              <p>
                Phone: <a href={CONTACT_PHONE_HREF}>{CONTACT_PHONE}</a></p>
              <p>
                Registered address: Zylon Labs, New Delhi, India
              </p>
            </address>
          </section>
        </article>
      </main>
    </SiteLayout>
  );
};

export default Privacy;