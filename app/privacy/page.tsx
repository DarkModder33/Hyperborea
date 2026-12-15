import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { site } from '../../lib/site';

export default function PrivacyPage() {
  return (
    <main>
      <Nav />
      <section className="mx-auto max-w-3xl px-5 pb-24 pt-32">
        <p className="mono text-xs tracking-[0.2em] text-[#00ff9f]">LEGAL</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">Privacy policy</h1>
        <p className="mt-3 text-sm text-white/40">Last updated: December 2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-white/60">
          <div>
            <h2 className="text-lg font-semibold text-white">Who we are</h2>
            <p className="mt-2">
              TradeHax / Hyperion is operated by Michael O&apos;Flaherty ({site.region}). Contact:{' '}
              <a href={`mailto:${site.email}`} className="text-[#00ff9f]">
                {site.email}
              </a>
              .
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">What we collect</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              <li>Contact details you submit (name, email, phone, message) via quote forms.</li>
              <li>
                A keyed hash of your source IP for hourly abuse controls; the lead intake service does not store
                the raw IP address with your request.
              </li>
              <li>Basic technical data from hosting/CDN (IP, user agent, pages viewed) as processed by Cloudflare.</li>
              <li>Optional analytics events in your browser session used to improve conversion flows (estimate interactions, CTA clicks). These are not sold.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">How we use it</h2>
            <p className="mt-2">
              To respond to quote requests, deliver services you hire us for, improve the site, and meet legal
              obligations. We do not sell personal information or add quote requests to a marketing list. If you
              agree to be contacted, we store your request in Cloudflare D1 and send an automatic receipt and
              internal notification by email so we can prepare a written scope.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">Third parties</h2>
            <p className="mt-2">
              Cloudflare (hosting, CDN, security, and lead storage) and Resend (automated quote receipts and owner
              notifications). Payment processors only if you explicitly accept a written scope and choose to pay
              (e.g. Stripe/PayPal when used). Social platforms if you choose to visit our linked profiles.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">Retention</h2>
            <p className="mt-2">
              Quote-intake records and queued email metadata are automatically deleted after 180
              days. If you accept a scope, project and accounting records may be kept separately for as long as
              needed to provide the service and meet legal obligations.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">Your choices</h2>
            <p className="mt-2">
              Email {site.email} to request access, correction, or deletion of personal data you have sent us,
              subject to legal limits.
            </p>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">Market / research tools</h2>
            <p className="mt-2">
              Any simulation or research interfaces on this site are educational only. They are not a broker,
              do not route live orders, and do not constitute investment advice.
            </p>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
