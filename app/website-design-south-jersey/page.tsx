import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { site } from '../../lib/site';
import { pageMeta } from '../../lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Website Design South Jersey | Egg Harbor · Atlantic County · Shore',
  description:
    'Local founder builds conversion websites for South Jersey service businesses — Egg Harbor Township, Atlantic City, Mays Landing, Ocean City area. Written scope before invoice. Sites from $499. Growth System $1,500–$5,000.',
  path: '/website-design-south-jersey'
});

const towns = [
  'Egg Harbor Township',
  'Atlantic City',
  'Mays Landing',
  'Pleasantville',
  'Absecon',
  'Galloway',
  'Ocean City',
  'Somers Point',
  'Linwood',
  'Northfield',
  'Ventnor',
  'Hammonton'
];

export default function SouthJerseyWebPage() {
  return (
    <main>
      <Nav />
      <section className="mx-auto max-w-6xl px-5 pb-24 pt-32">
        <p className="mono text-xs tracking-[0.2em] text-[#00ff9f]">SOUTH JERSEY · ATLANTIC COUNTY</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
          Website design for South Jersey service businesses that need more booked work.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-white/55">
          TradeHax is founder-led, based in the Egg Harbor Township / Atlantic County area. We build mobile-first
          sites, intake systems, and light automation so local owners stop losing jobs to competitors with a better
          online path.
        </p>

        <div className="mt-10 flex flex-wrap gap-3">
          <a href="/contact" className="btn-primary">
            Request a written scope <ArrowRight className="h-4 w-4" />
          </a>
          <a href={`tel:${site.phoneTel}`} className="btn-ghost">
            {site.phoneDisplay}
          </a>
        </div>

        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {[
            {
              title: 'Sites that convert',
              body: 'Clear offer, proof, and a path to a scope request — not a brochure that sits idle.'
            },
            {
              title: 'Local + remote',
              body: 'Meet or mail-in when it helps. Most builds ship remote with the same written-scope standard.'
            },
            {
              title: 'Care after launch',
              body: 'From $250/mo so the site stays up, fixed, and improved instead of rotting after go-live.'
            }
          ].map((card) => (
            <article key={card.title} className="glass rounded-3xl p-6">
              <h2 className="text-xl font-semibold">{card.title}</h2>
              <p className="mt-3 text-sm text-white/50">{card.body}</p>
            </article>
          ))}
        </div>

        <div className="mt-20">
          <h2 className="text-2xl font-semibold sm:text-3xl">What South Jersey owners usually need</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {[
              'A site that loads fast on a phone and asks for the next step',
              'Booking or estimate intake instead of “email us sometime”',
              'Honest pricing ranges so the first call is not a surprise',
              'AI or workflow automation that cuts admin hours',
              'Someone local who still writes scope before the invoice'
            ].map((item) => (
              <li key={item} className="flex gap-3 text-sm text-white/65">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00ff9f]" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-20">
          <h2 className="text-2xl font-semibold">Towns we serve in Atlantic County and the Shore</h2>
          <p className="mt-3 max-w-2xl text-sm text-white/50">
            Remote work is fine nationwide. These are the local areas where in-person or mail-in coordination is
            easiest.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {towns.map((t) => (
              <span
                key={t}
                className="rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs text-white/60"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-20 glass-strong rounded-3xl p-8 sm:p-10">
          <h2 className="text-xl font-semibold sm:text-2xl">Pricing that stays honest</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-[#00ff9f]">From $499</p>
              <p className="mt-1 font-medium">Website systems</p>
            </div>
            <div>
              <p className="text-sm text-[#00ff9f]">$1,500–$5,000</p>
              <p className="mt-1 font-medium">Growth System (flagship)</p>
            </div>
            <div>
              <p className="text-sm text-[#00ff9f]">From $250/mo</p>
              <p className="mt-1 font-medium">Care retainers</p>
            </div>
          </div>
          <a href="/contact" className="btn-primary mt-8 inline-flex">
            Get a 24h scope target <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>
      <Footer />
    </main>
  );
}
