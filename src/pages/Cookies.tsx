import { SiteLayout } from "@/components/site/SiteLayout";
import { usePageMeta } from "@/hooks/usePageMeta";
import { SITE_NAME, ORG_LEGAL_NAME, LEGAL_LAST_UPDATED_HUMAN, CONTACT_EMAIL } from "@/content/site";

const Cookies = () => {
  usePageMeta({ title: "Cookie & Tracking Policy" });

  return (
    <SiteLayout>
      <main className="max-w-3xl mx-auto px-6 py-16 relative z-10">
        <header className="mb-12">
          <h1 className="text-4xl font-bold mb-4">{SITE_NAME} — Cookie &amp; Tracking Policy</h1>
          <p className="text-zinc-400">
            Last updated: {LEGAL_LAST_UPDATED_HUMAN}
          </p>
        </header>

        <article className="prose prose-invert max-w-none space-y-10">
          <section>
            <h2>1. What Are Cookies</h2>
            <p>
              Cookies are small text files stored on your device when you visit a website. They help the site remember your preferences,
              keep you signed in, and understand how you use the service.
            </p>
          </section>

          <section>
            <h2>2. Categories We Use</h2>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="border border-white/10 p-2 text-left text-zinc-300">Category</th>
                  <th className="border border-white/10 p-2 text-left text-zinc-300">Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-white/10 p-2 font-medium">Essential</td>
                  <td className="border border-white/10 p-2">
                    Strictly necessary for the site to function (authentication, security, load balancing).
                  </td>
                </tr>
                <tr>
                  <td className="border border-white/10 p-2 font-medium">Preferences</td>
                  <td className="border border-white/10 p-2">
                    Remember your settings, theme, and language choices.
                  </td>
                </tr>
                <tr>
                  <td className="border border-white/10 p-2 font-medium">Analytics</td>
                  <td className="border border-white/10 p-2">
                    Help us understand how the site is used so we can improve it.
                  </td>
                </tr>
                <tr>
                  <td className="border border-white/10 p-2 font-medium">Tracking/Marketing</td>
                  <td className="border border-white/10 p-2">
                    Used for advertising and cross-site tracking. We do not allow non-essential tracking
                    without your consent.
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section>
            <h2>3. Third-Party Cookies</h2>
            <p>
              We may allow third-party service providers to place cookies on your device for the purposes
              described above. Third-party cookies may include analytics (e.g., Plausible), authentication
              (e.g., Google OAuth), and payment processing (e.g., Razorpay).
            </p>
          </section>

          <section>
            <h2>4. Cookie Duration</h2>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="border border-white/10 p-2 text-left text-zinc-300">Duration</th>
                  <th className="border border-white/10 p-2 text-left text-zinc-300">Type</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-white/10 p-2">Session cookies</td>
                  <td className="border border-white/10 p-2">
                    Temporary; removed when you close your browser.
                  </td>
                </tr>
                <tr>
                  <td className="border border-white/10 p-2">Persistent cookies</td>
                  <td className="border border-white/10 p-2">
                    Remain on your device until they expire or you delete them.
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <section>
            <h2>5. User Controls &amp; Consent</h2>
            <p>
              You can manage your cookie preferences through your browser settings or via our cookie
              consent banner. You have the right to:
            </p>

            <ul className="list-disc pl-6 mt-2 space-y-2 text-muted-foreground font-medium">
              <li>
                <strong>Accept</strong> all cookies.
              </li>
              <li>
                <strong>Reject</strong> non-essential cookies.
              </li>
              <li>
                <strong>Delete</strong> existing cookies stored on your device.
              </li>
              <li>
                <strong>Opt-out</strong> of cross-site tracking and behavioral advertising under
                India's DPDP Act 2023 and US CCPA/CPRA.
              </li>
            </ul>

            <p>
              <strong>India (DPDP Act 2023):</strong> Consent for non-essential cookies must be
              freely given, specific, informed, and unambiguous. You may withdraw consent at any
              time.
            </p>

            <p>
              <strong>US (CCPA/CPRA):</strong> You may opt-out of the "sale" or "share" of your
              personal information via our cookie banner or browser settings.
            </p>
          </section>

          <section>
            <h2>6. International Data Transfers</h2>
            <p>
              Data collected via cookies may be processed on servers located in the United States,
              European Union, and Asia-Pacific region. The same international data transfer
              protections outlined in our Privacy Policy apply.
            </p>
          </section>

          <section>
            <h2>7. Security</h2>
            <p>
              Cookie data is stored securely and accessed only by authorized systems. We do not
              store sensitive personal data (health, biometrics, precise location) in cookies.
            </p>
          </section>

          <section>
            <h2>8. Changes to This Policy</h2>
            <p>
              We will update this policy when we add/remove cookies or change purposes. The
              "Last updated" date reflects the latest change.
            </p>
          </section>

          <section>
            <h2>9. Contact</h2>
            <address className="not-italic">
              <p><strong>{ORG_LEGAL_NAME}</strong></p>
              <p>Email: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
              <p>Registered address: Zylon Labs, New Delhi, India</p>
            </address>
          </section>
        </article>
      </main>
    </SiteLayout>
  );
};

export default Cookies;