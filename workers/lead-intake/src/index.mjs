const MAX_BODY_BYTES = 12 * 1024;
const MAX_REQUESTS_PER_HOUR = 5;
const RATE_WINDOW_SECONDS = 60 * 60;
const LEAD_RETENTION_SECONDS = 180 * 24 * 60 * 60;
const MAX_EMAIL_ATTEMPTS = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SERVICES = new Set([
  'Device / software repair',
  'Website system',
  'Care retainer',
  'Custom automation',
  'Other',
  'Intelligence waitlist'
]);
const BUDGETS = new Set(['Under $200', '$200–$500', '$500–$1,500', '$1,500+', 'Not sure yet']);
const PRODUCTION_ORIGINS = new Set(['https://tradehax.net', 'https://www.tradehax.net']);

function isAllowedOrigin(origin, environment) {
  if (PRODUCTION_ORIGINS.has(origin)) return true;
  return environment === 'development' && /^http:\/\/(localhost|127\.0\.0\.1):300[0-1]$/.test(origin);
}

function jsonResponse(origin, status, body, methods = "POST, OPTIONS") {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'Referrer-Policy': 'no-referrer',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff'
  });
  if (origin && (PRODUCTION_ORIGINS.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1):300[0-1]$/.test(origin))) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Methods', methods);
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Idempotency-Key');
    headers.set('Access-Control-Max-Age', '600');
  }
  return new Response(JSON.stringify(body), { status, headers });
}

async function readJsonBody(request) {
  const declaredLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return { error: 'too_large' };
  }
  if (!request.body) return { error: 'invalid' };

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return { error: 'too_large' };
    }
    chunks.push(value);
  }

  const bodyBytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bodyBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bodyBytes)) };
  } catch {
    return { error: 'invalid' };
  }
}

export function validateLead(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: { form: 'Enter a valid request.' } };
  }

  const errors = {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const service = typeof input.service === 'string' ? input.service : '';
  const budget = typeof input.budget === 'string' ? input.budget.trim() : '';
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  const estimateNote = typeof input.estimateNote === 'string' ? input.estimateNote.trim() : '';

  if (name.length < 2 || name.length > 120 || /[\u0000-\u001f\u007f]/.test(name)) {
    errors.name = 'Enter a name between 2 and 120 characters.';
  }
  if (email.length > 200 || !EMAIL_RE.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (phone.length > 30 || (phone && (!/^[+]?[(]?[0-9]{1,4}[)]?[-\s./0-9]{6,18}$/.test(phone) || phone.replace(/\D/g, '').length < 7 || phone.replace(/\D/g, '').length > 15))) {
    errors.phone = 'Enter a valid phone number or leave it blank.';
  }
  if (!SERVICES.has(service)) errors.service = 'Choose a listed service.';
  if (budget && !BUDGETS.has(budget)) errors.budget = 'Choose a listed budget or leave it blank.';
  if (message.length < 10 || message.length > 4000) {
    errors.message = 'Keep the request details between 10 and 4000 characters.';
  }
  if (estimateNote.length > 200) errors.estimateNote = 'Estimate details are too long.';
  if (input.consent !== true) errors.consent = 'Consent to a reply is required.';

  if (Object.keys(errors).length) return { errors };
  return {
    value: {
      name,
      email,
      phone,
      service,
      budget,
      message,
      estimateNote
    }
  };
}

async function hashClientAddress(ipAddress, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(ipAddress)));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function consumeRateLimit(db, ipAddress, secret, now) {
  const clientHash = await hashClientAddress(ipAddress, secret);
  const windowStart = Math.floor(now / RATE_WINDOW_SECONDS) * RATE_WINDOW_SECONDS;
  const result = await db.prepare(`
    INSERT INTO rate_limits (client_hash, window_start, count)
    VALUES (?, ?, 1)
    ON CONFLICT (client_hash, window_start)
    DO UPDATE SET count = count + 1
    WHERE count < ?
    RETURNING count
  `).bind(clientHash, windowStart, MAX_REQUESTS_PER_HOUR).first();
  return result !== null;
}

function deliveryVerified(env) {
  return env.DELIVERY_VERIFIED === 'true' && Boolean(env.RESEND_API_KEY && env.FROM_EMAIL && env.OWNER_EMAIL);
}
async function databaseReady(env) {
  if (!env.LEADS_DB) return false;
  try {
    const row = await env.LEADS_DB.prepare("SELECT COUNT(*) AS table_count FROM sqlite_master WHERE type='table' AND name IN ('leads','email_outbox','rate_limits')").first();
    return row?.table_count === 3;
  } catch { return false; }
}
async function submitLead(request, env, origin, now) {
  if (!env.LEADS_DB || !env.RATE_LIMIT_SECRET) {
    return jsonResponse(origin, 503, { error: 'Lead intake is temporarily unavailable.' });
  }
  if (!deliveryVerified(env)) {
    return jsonResponse(origin, 503, { error: 'Lead intake is temporarily unavailable.' });
  }
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    return jsonResponse(origin, 415, { error: 'Send the request as JSON.' });
  }

  const parsed = await readJsonBody(request);
  if (parsed.error === 'too_large') return jsonResponse(origin, 413, { error: 'Request is too large.' });
  if (parsed.error) return jsonResponse(origin, 400, { error: 'Request body must be valid JSON.' });

  const idempotencyKey = request.headers.get('idempotency-key') || '';
  if (!UUID_RE.test(idempotencyKey)) {
    return jsonResponse(origin, 400, { error: 'A valid request key is required.' });
  }

  const ipAddress = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!(await consumeRateLimit(env.LEADS_DB, ipAddress, env.RATE_LIMIT_SECRET, now))) {
    return jsonResponse(origin, 429, { error: 'Request limit reached. Try again later.' });
  }

  if (typeof parsed.value?.website === 'string' && parsed.value.website.trim()) {
    return jsonResponse(origin, 202, { received: true });
  }

  const validation = validateLead(parsed.value);
  if (validation.errors) return jsonResponse(origin, 400, { error: 'Check the request fields.', fields: validation.errors });

  const leadId = crypto.randomUUID();
  const data = validation.value;
  const statements = [
    env.LEADS_DB.prepare(`
      INSERT INTO leads (
        id, idempotency_key, name, email, phone, service, budget, message,
        estimate_note, consent_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (idempotency_key) DO NOTHING
    `).bind(
      leadId,
      idempotencyKey,
      data.name,
      data.email,
      data.phone || null,
      data.service,
      data.budget || null,
      data.message,
      data.estimateNote || null,
      now,
      now
    ),
    ...['confirmation', 'owner_notification'].map((kind) =>
      env.LEADS_DB.prepare(`
        INSERT INTO email_outbox (
          id, lead_id, kind, status, attempts, next_attempt_at, created_at
        )
        SELECT ?, ?, ?, 'pending', 0, ?, ?
        WHERE EXISTS (SELECT 1 FROM leads WHERE id = ?)
      `).bind(crypto.randomUUID(), leadId, kind, now, now, leadId)
    )
  ];

  await env.LEADS_DB.batch(statements);
  const stored = await env.LEADS_DB.prepare(
    'SELECT id FROM leads WHERE idempotency_key = ?'
  ).bind(idempotencyKey).first();
  if (!stored) throw new Error('Lead insert did not produce a stored record.');
  return jsonResponse(origin, 202, { received: true });
}

function emailContent(row, env) {
  if (row.kind === 'confirmation') {
    return {
      to: [row.email],
      reply_to: env.OWNER_EMAIL,
      subject: 'We received your TradeHax scope request',
      text: [
        `Hi ${row.name},`,
        '',
        'We received your request. We will review it and follow up with a written scope covering deliverables, price, and timing.',
        'Nothing is scheduled or charged until you accept that written scope.',
        '',
        'This is a service-request receipt, not a marketing subscription.',
        '',
        'TradeHax',
        env.OWNER_EMAIL
      ].join('\n')
    };
  }
  return {
    to: [env.OWNER_EMAIL],
    reply_to: row.email,
    subject: `New TradeHax scope request: ${row.service}`,
    text: [
      `Name: ${row.name}`,
      `Email: ${row.email}`,
      `Phone: ${row.phone || 'Not provided'}`,
      `Service: ${row.service}`,
      `Budget: ${row.budget || 'Not specified'}`,
      `Estimate: ${row.estimate_note || 'Not provided'}`,
      '',
      'Request details:',
      row.message,
      '',
      `Submitted: ${new Date(row.created_at * 1000).toISOString()}`
    ].join('\n')
  };
}

async function deliverOutbox(env, now) {
  if (!deliveryVerified(env)) {
    console.error('Lead email delivery is not configured; outbox items remain pending.');
    return;
  }

  const due = await env.LEADS_DB.prepare(`
    SELECT o.id, o.lead_id, o.kind, o.attempts, l.name, l.email, l.phone,
           l.service, l.budget, l.message, l.estimate_note, l.created_at
    FROM email_outbox o
    JOIN leads l ON l.id = o.lead_id
    WHERE (o.status = 'pending' AND o.next_attempt_at <= ?)
       OR (o.status = 'sending' AND o.locked_until <= ?)
    ORDER BY o.created_at
    LIMIT 20
  `).bind(now, now).all();

  for (const row of due.results || []) {
    const claimNow = Math.floor(Date.now() / 1000);
    const claim = await env.LEADS_DB.prepare(`
      UPDATE email_outbox
      SET status = 'sending', locked_until = ?
      WHERE id = ?
        AND ((status = 'pending' AND next_attempt_at <= ?)
          OR (status = 'sending' AND locked_until <= ?))
      RETURNING id
    `).bind(claimNow + 600, row.id, claimNow, claimNow).first();
    if (!claim) continue;

    try {
      const email = emailContent(row, env);
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': `${row.kind}/${row.lead_id}`
        },
        body: JSON.stringify({ from: env.FROM_EMAIL, ...email })
      });
      if (!response.ok) throw new Error(`provider_http_${response.status}`);
      await env.LEADS_DB.prepare(`
        UPDATE email_outbox
        SET status = 'sent', sent_at = ?, locked_until = 0, last_error = NULL
        WHERE id = ?
      `).bind(now, row.id).run();
    } catch (error) {
      const attempts = row.attempts + 1;
      const errorCode = error instanceof Error && /^provider_http_\d{3}$/.test(error.message)
        ? error.message
        : 'delivery_error';
      const permanentProviderError =
        /^provider_http_4\d\d$/.test(errorCode) &&
        errorCode !== 'provider_http_409' &&
        errorCode !== 'provider_http_429';
      const failed = permanentProviderError || attempts >= MAX_EMAIL_ATTEMPTS;
      const delay = Math.min(300 * (2 ** (attempts - 1)), 12 * 60 * 60);
      await env.LEADS_DB.prepare(`
        UPDATE email_outbox
        SET status = ?, attempts = ?, next_attempt_at = ?, locked_until = 0, last_error = ?
        WHERE id = ?
      `).bind(failed ? 'failed' : 'pending', attempts, now + delay, errorCode, row.id).run();
      console.warn('Lead email delivery failed.', { outboxId: row.id, attempts, errorCode });
    }
  }
}

async function runScheduledWork(env, now) {
  if (!env.LEADS_DB) throw new Error('LEADS_DB binding is missing.');
  if (!deliveryVerified(env)) return;
  await deliverOutbox(env, now);
  await env.LEADS_DB.prepare('DELETE FROM leads WHERE created_at < ?')
    .bind(now - LEAD_RETENTION_SECONDS)
    .run();
  await env.LEADS_DB.prepare('DELETE FROM rate_limits WHERE window_start < ?')
    .bind(now - 24 * 60 * 60)
    .run();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') || '';
    const allowed = isAllowedOrigin(origin, env.ENVIRONMENT);

    if (url.pathname === '/health' && request.method === 'OPTIONS') {
      if (!allowed) return jsonResponse(null,403,{error:'Origin not allowed.'});
      return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Vary':'Origin','Cache-Control':'no-store'}});
    }
    if (url.pathname === '/health' && request.method === 'GET') {
      const db = await databaseReady(env);
      const deliveryConfigured = deliveryVerified(env);
      const rateLimiterConfigured = Boolean(env.RATE_LIMIT_SECRET);
      const ok = db && deliveryConfigured && rateLimiterConfigured;
      return jsonResponse(allowed ? origin : null, ok ? 200 : 503, { ok, db, deliveryConfigured, rateLimiterConfigured }, "GET, OPTIONS");
    }
    if (url.pathname !== '/api/leads') {
      return jsonResponse(allowed ? origin : null, 404, { error: 'Not found.' });
    }
    if (!allowed) return jsonResponse(null, 403, { error: 'Origin not allowed.' });
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key',
          'Access-Control-Max-Age': '600',
          'Cache-Control': 'no-store',
          'Vary': 'Origin'
        }
      });
    }
    if (request.method !== 'POST') {
      return jsonResponse(origin, 405, { error: 'Use POST for quote requests.' });
    }

    try {
      const now = Math.floor(Date.now() / 1000);
      return await submitLead(request, env, origin, now);
    } catch (error) {
      console.error('Lead intake request failed.', error instanceof Error ? error.name : 'unknown');
      return jsonResponse(origin, 503, { error: 'We could not store your request. Please retry or email us directly.' });
    }
  },

  scheduled(_controller, env, ctx) {
    ctx.waitUntil((async () => {
      try {
        await runScheduledWork(env, Math.floor(Date.now() / 1000));
      } catch (error) {
        console.error('Lead intake scheduled work failed.', error instanceof Error ? error.name : 'unknown');
        throw error;
      }
    })());
  }
};
