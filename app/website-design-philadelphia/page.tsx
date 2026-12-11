import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { site } from '../../lib/site';
import { pageMeta } from '../../lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Website Design Philadelphia | Greater Philly Service Businesses',
  description:
    'Conversion websites and AI automation for Greater Philadelphia service businesses. Founder-led. Written scope before invoice. Sites from $499. Growth System $1,500–$5,000. Remote-first with South Jersey roots.',
  path: '/website-design-philadelphia'
});

export default function PhillyWebPage() {
  return (
    <main>
      <Nav />
      <section className="mx-auto max-w-6xl px-5 pb-24 pt-32">
        <p className="mono text-xs tracking-[0.2em] text-[#00ff9f]">GREATER PHILADELPHIA</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
          Website design and automation for Philadelphia-area service businesses.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-white/55">
          TradeHax builds revenue-focused sites and systems for owners who need a clear path from visitor to booked
          work. Remote-first execution, South Jersey base, same written-scope standard whether you are in Center City
          or across the river.
        </p>

        <div className="mt-10 flex flex-wrap gap-3">
          <a href="/contact" className="btn-primary">
            Request a written scope <ArrowRight className="h-4 w-4" />
          </a>
          <a href={`tel:${site.phoneTel}`} className="btn-ghost">
            {site.phoneDisplay}
          </a>
        </div>

        <div className="mt-16 grid gap-5 md:grid-cols-2">
          <article className="glass rounded-3xl p-8">
            <h2 className="text-xl font-semibold">What we ship</h2>
            <ul className="mt-5 space-y-2 text-sm text-white/60">
              <li>Conversion websites and landing systems</li>
              <li>Booking / estimate intake flows</li>
              <li>AI and workflow automation that cuts admin</li>
              <li>Care retainers so the site stays healthy</li>
            </ul>
          </article>
          <article className="glass rounded-3xl p-8">
            <h2 className="text-xl font-semibold">How work starts</h2>
            <ul className="mt-5 space-y-2 text-sm text-white/60">
              <li>You describe the outcome you need</li>
              <li>We reply with a written scope target (24h goal)</li>
              <li>No invoice expansion without a new scope</li>
              <li>Deploy on Cloudflare / modern stack by default</li>
            </ul>
          </article>
        </div>

        <div className="mt-20 glass-strong rounded-3xl p-8 sm:p-10">
          <h2 className="text-xl font-semibold sm:text-2xl">Flagship: Growth System $1,500–$5,000</h2>
          <p className="mt-3 max-w-2xl text-sm text-white/50">
            One packaged outcome — site, intake, and automation hooks — instead of five disconnected micro-projects.
            Scoped to your stack before work expands.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/services" className="btn-ghost">
              See all services
            </a>
            <a href="/contact" className="btn-primary">
              Start a scope <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
