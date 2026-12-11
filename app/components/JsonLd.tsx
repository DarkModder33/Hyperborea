import { SITE_URL } from '../../lib/seo';
import { site } from '../../lib/site';

/** LocalBusiness + WebSite + Service JSON-LD for local search rich results */
export default function JsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'TradeHax',
        description:
          'Website design, AI automation, and Care retainers for service businesses in South Jersey and Greater Philadelphia.',
        publisher: { '@id': `${SITE_URL}/#business` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/insights?q={search_term_string}`,
          'query-input': 'required name=search_term_string'
        }
      },
      {
        '@type': ['LocalBusiness', 'ProfessionalService'],
        '@id': `${SITE_URL}/#business`,
        name: 'TradeHax',
        legalName: 'TradeHax',
        url: SITE_URL,
        email: site.email,
        telephone: site.phoneTel,
        image: `${SITE_URL}/og/default.png`,
        logo: `${SITE_URL}/icon.svg`,
        description:
          'Founder-led website builds, business automation, device repair, and monthly Care retainers. Serving South Jersey (Atlantic County, Egg Harbor Township, Atlantic City area) and Greater Philadelphia, plus remote clients nationwide.',
        priceRange: '$299–$5000',
        currenciesAccepted: 'USD',
        paymentAccepted: 'PayPal, Stripe, Credit Card',
        areaServed: [
          { '@type': 'AdministrativeArea', name: 'South Jersey' },
          { '@type': 'AdministrativeArea', name: 'Atlantic County' },
          { '@type': 'City', name: 'Egg Harbor Township' },
          { '@type': 'City', name: 'Atlantic City' },
          { '@type': 'City', name: 'Philadelphia' },
          { '@type': 'AdministrativeArea', name: 'Greater Philadelphia' },
          { '@type': 'Country', name: 'United States' }
        ],
        address: {
          '@type': 'PostalAddress',
          addressRegion: 'NJ',
          addressCountry: 'US',
          addressLocality: 'Egg Harbor Township'
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 39.4029,
          longitude: -74.6171
        },
        sameAs: site.socials.map((s) => s.href),
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'TradeHax services',
          itemListElement: [
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Website design & development',
                description:
                  'Conversion-focused websites and landing systems for service businesses. From $499.'
              }
            },
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Growth System',
                description:
                  'Flagship web + intake + automation package. $1,500–$5,000.'
              }
            },
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Business automation',
                description: 'Lead routing, workflow scripts, admin time reduction. From $299.'
              }
            },
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Care retainer',
                description: 'Priority fixes, uptime checks, small updates. From $250/mo.'
              }
            }
          ]
        }
      }
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
