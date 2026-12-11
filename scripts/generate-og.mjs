/**
 * Build-time Open Graph images (static export compatible).
 * 1200×630, safe margins, high-contrast ink + gold/mint brand system.
 * Run: npm run generate-og  (also runs automatically on npm run build)
 *
 * Windows note: next/og ESM resolution is flaky — we try several import paths.
 */
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { createElement } from 'react';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const outDir = join(root, 'public', 'og');
const require = createRequire(import.meta.url);

const insights = [
  {
    slug: 'what-a-299-website-includes',
    title: 'What a $299 website actually includes',
    category: 'BUILDS'
  },
  {
    slug: 'mail-in-phone-repair-checklist',
    title: 'Mail-in phone repair: checklist before you ship',
    category: 'REPAIRS'
  },
  {
    slug: 'scope-before-invoice',
    title: 'Why scope-before-invoice closes more work',
    category: 'OPERATIONS'
  }
];

function frame(title, subtitle, badge) {
  return createElement(
    'div',
    {
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#0B0D12',
        padding: '64px 72px',
        fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
        position: 'relative'
      }
    },
    createElement('div', {
      style: {
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(ellipse 70% 55% at 10% 15%, rgba(0,255,159,0.12) 0%, transparent 50%), radial-gradient(ellipse 55% 45% at 90% 85%, rgba(168,85,247,0.10) 0%, transparent 50%)'
      }
    }),
    createElement(
      'div',
      {
        style: {
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          gap: '16px'
        }
      },
      createElement(
        'div',
        {
          style: {
            width: '56px',
            height: '56px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #00ff9f, #a855f7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#0B0D12',
            fontSize: '22px',
            fontWeight: 800,
            boxShadow: '0 0 28px rgba(0,255,159,0.25)'
          }
        },
        'TH'
      ),
      createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column' } },
        createElement(
          'div',
          { style: { color: '#f4f4f5', fontSize: '28px', fontWeight: 700, letterSpacing: '-0.02em' } },
          'TradeHax'
        ),
        createElement(
          'div',
          { style: { color: 'rgba(255,255,255,0.42)', fontSize: '16px', fontWeight: 500 } },
          'Premier execution · Wealth from shipped work'
        )
      )
    ),
    createElement(
      'div',
      {
        style: {
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          maxWidth: '980px'
        }
      },
      badge
        ? createElement(
            'div',
            {
              style: {
                display: 'flex',
                color: '#00ff9f',
                fontSize: '16px',
                fontWeight: 700,
                letterSpacing: '0.16em',
                textTransform: 'uppercase'
              }
            },
            badge
          )
        : null,
      createElement(
        'div',
        {
          style: {
            display: 'flex',
            color: '#ffffff',
            fontSize: title.length > 52 ? '48px' : title.length > 40 ? '54px' : '58px',
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: '-0.03em'
          }
        },
        title
      ),
      subtitle
        ? createElement(
            'div',
            {
              style: {
                display: 'flex',
                color: 'rgba(255,255,255,0.58)',
                fontSize: '24px',
                lineHeight: 1.35,
                maxWidth: '900px'
              }
            },
            subtitle
          )
        : null
    ),
    createElement(
      'div',
      {
        style: {
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid rgba(255,255,255,0.1)',
          paddingTop: '24px'
        }
      },
      createElement(
        'div',
        { style: { color: '#00ff9f', fontSize: '22px', fontWeight: 650 } },
        'tradehax.net'
      ),
      createElement(
        'div',
        { style: { color: 'rgba(255,255,255,0.38)', fontSize: '18px' } },
        'Written scope · 24h reply · Founder-led'
      )
    )
  );
}

async function loadImageResponse() {
  const attempts = [
    async () => (await import('next/og.js')).ImageResponse,
    async () => (await import('next/og')).ImageResponse,
    async () => require('next/dist/compiled/@vercel/og').ImageResponse,
    async () => require('@vercel/og').ImageResponse
  ];
  const errors = [];
  for (const attempt of attempts) {
    try {
      const ImageResponse = await attempt();
      if (typeof ImageResponse === 'function') return ImageResponse;
    } catch (err) {
      errors.push(err && err.message ? err.message : String(err));
    }
  }
  throw new Error(
    'Could not load ImageResponse from next/og. Tried next/og.js, next/og, next/dist/compiled/@vercel/og, @vercel/og.\n' +
      errors.map((e, i) => `  ${i + 1}. ${e}`).join('\n') +
      '\n\nFallback: copy a pre-made 1200x630 PNG to public/og/default.png and re-run the build without generate-og, or install @vercel/og.'
  );
}

async function writePng(filename, element, ImageResponse) {
  const res = new ImageResponse(element, {
    width: 1200,
    height: 630
  });
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(join(outDir, filename), buf);
  console.log('OG →', filename, `(${buf.length} bytes)`);
}

async function main() {
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

  const ImageResponse = await loadImageResponse();

  await writePng(
    'default.png',
    frame(
      'Websites, automations & Care that get you more booked work.',
      'Growth System $1,500–$5,000 · Care from $250/mo · Greater Philadelphia + remote',
      'PREMIER EXECUTION'
    ),
    ImageResponse
  );

  await writePng(
    'services.png',
    frame(
      'Work that ships. Systems that stay up.',
      'Growth System · Builds from $499 · Care retainers · Repairs',
      'SERVICES'
    ),
    ImageResponse
  );

  await writePng(
    'care.png',
    frame(
      'Care retainer — from $250 / mo',
      'Priority fixes, uptime checks, small updates. Compounding after launch.',
      'RECURRING'
    ),
    ImageResponse
  );

  await writePng(
    'portfolio.png',
    frame('Proof over pitch decks.', 'Problem · range · result — same standard as this site.', 'PORTFOLIO'),
    ImageResponse
  );

  await writePng(
    'contact.png',
    frame('Request a written scope.', '24h reply target · Greater Philadelphia + worldwide', 'CONTACT'),
    ImageResponse
  );

  await writePng(
    'insights.png',
    frame('Guides that rank and convert.', 'Practical posts tied to repairs, builds, and retainers.', 'INSIGHTS'),
    ImageResponse
  );

  for (const post of insights) {
    await writePng(
      `insight-${post.slug}.png`,
      frame(post.title, 'TradeHax Insights', post.category),
      ImageResponse
    );
  }

  console.log('Open Graph images generated in public/og/ (1200×630 PNG)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
