import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import worker, { validateLead } from '../src/index.mjs';

const origin = 'https://tradehax.net';
const validPayload = {
  name: 'Test Customer',
  email: 'test@example.com',
  phone: '',
  service: 'Website system',
  budget: '$200–$500',
  message: 'A short description of the site project.',
  estimateNote: '',
  consent: true,
  website: ''
};

class FakeStatement {
  constructor(database, query) {
    this.database = database;
    this.query = query;
    this.values = [];
  }

  bind(...values) {
    this.values = values;
    return this;
  }

  async first() {
    if (this.query.includes("sqlite_master")) return {table_count:3};
    if (this.query.includes('INSERT INTO rate_limits')) {
      const [clientHash, windowStart, limit] = this.values;
      const key = `${clientHash}:${windowStart}`;
      const count = this.database.rateCounts.get(key) || 0;
      if (count >= limit) return null;
      this.database.rateCounts.set(key, count + 1);
      return { count: count + 1 };
    }
    if (this.query.includes('SELECT id FROM leads WHERE idempotency_key')) {
      const lead = this.database.leads.get(this.values[0]);
      return lead ? { id: lead.id } : null;
    }
    if (this.query.includes('UPDATE email_outbox')) {
      const row = this.database.outbox.find((item) => item.id === this.values[1]);
      if (!row || (row.status !== 'pending' && row.status !== 'sending')) return null;
      if (row.status === 'sending' && row.lockedUntil > Math.floor(Date.now() / 1000)) return null;
      row.status = 'sending';
      row.lockedUntil = this.values[0];
      return { id: row.id };
    }
    return null;
  }

  async all() {
    if (!this.query.includes('FROM email_outbox o')) return { results: [] };
    const now = this.values[0];
    return {
      results: this.database.outbox
        .filter((row) => row.status === 'pending' && row.nextAttemptAt <= now)
        .map((row) => ({
          ...this.database.leadsById.get(row.leadId),
          ...row,
          created_at: this.database.leadsById.get(row.leadId).created_at
        }))
    };
  }

  async run() {
    if (!this.query.includes('UPDATE email_outbox')) return {};
    const isSentUpdate = this.query.includes("status = 'sent'");
    const id = isSentUpdate ? this.values[1] : this.values[4];
    const row = this.database.outbox.find((item) => item.id === id);
    if (!row) return {};
    if (isSentUpdate) {
      row.status = 'sent';
      row.sentAt = this.values[0];
    } else {
      [row.status, row.attempts, row.nextAttemptAt, row.lastError] = this.values;
    }
    return {};
  }
}

class FakeDatabase {
  leads = new Map();
  leadsById = new Map();
  outbox = [];
  rateCounts = new Map();

  prepare(query) {
    return new FakeStatement(this, query);
  }

  async batch(statements) {
    for (const statement of statements) {
      if (statement.query.includes('INSERT INTO leads')) {
        const [id, key, name, email, phone, service, budget, message, estimate, consentAt, createdAt] =
          statement.values;
        if (!this.leads.has(key)) {
          const lead = {
            id,
            name,
            email,
            phone,
            service,
            budget,
            message,
            estimate_note: estimate,
            created_at: createdAt,
            consentAt
          };
          this.leads.set(key, lead);
          this.leadsById.set(id, lead);
        }
      } else if (statement.query.includes('INSERT INTO email_outbox')) {
        const [id, leadId, kind, nextAttemptAt, createdAt, existsForId] = statement.values;
        if (this.leadsById.has(existsForId)) {
          this.outbox.push({
            id,
            leadId,
            kind,
            status: 'pending',
            attempts: 0,
            nextAttemptAt,
            createdAt,
            lockedUntil: 0
          });
        }
      }
    }
    return [];
  }
}

function makeEnv(database = new FakeDatabase()) {
  return {
    LEADS_DB: database,
    RATE_LIMIT_SECRET: 'test-only-secret',
    RESEND_API_KEY: 'test-resend-key',
    DELIVERY_VERIFIED: 'true',
    FROM_EMAIL: 'TradeHax <leads@example.com>',
    OWNER_EMAIL: 'owner@example.com',
    ENVIRONMENT: 'production'
  };
}

function request(payload = validPayload, options = {}) {
  const headers = new Headers({
    Origin: options.origin || origin,
    'Content-Type': options.contentType || 'application/json',
    'Idempotency-Key': options.key || crypto.randomUUID(),
    'CF-Connecting-IP': options.ip || '192.0.2.10'
  });
  return new Request(options.url || 'https://worker.example/api/leads', {
    method: options.method || 'POST',
    headers,
    body: options.body ?? JSON.stringify(payload)
  });
}

async function runScheduled(env) {
  let scheduledWork;
  worker.scheduled({}, env, { waitUntil: (promise) => { scheduledWork = promise; } });
  await scheduledWork;
}

let originalFetch;
afterEach(() => {
  if (originalFetch) globalThis.fetch = originalFetch;
  originalFetch = undefined;
});

describe('lead intake worker', () => {
  it('requires explicit reply consent and validates the UI budget values', () => {
    assert.equal(validateLead(validPayload).errors, undefined);
    assert.equal(validateLead({ ...validPayload, consent: false }).errors.consent, 'Consent to a reply is required.');
  });

  it('limits CORS to the production site origins', async () => {
    const response = await worker.fetch(request(validPayload, { origin: 'https://elsewhere.example' }), makeEnv());
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  });

  it('answers preflight for an allowed origin without credentials', async () => {
    const response = await worker.fetch(new Request('https://worker.example/api/leads', {
      method: 'OPTIONS',
      headers: { Origin: origin }
    }), makeEnv());
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.equal(response.headers.get('access-control-allow-credentials'), null);
  });

  it('stores a lead and two outbox messages, then deduplicates a retry', async () => {
    const database = new FakeDatabase();
    const env = makeEnv(database);
    const key = crypto.randomUUID();

    const first = await worker.fetch(request(validPayload, { key }), env);
    const retry = await worker.fetch(request(validPayload, { key }), env);

    assert.equal(first.status, 202);
    assert.equal(retry.status, 202);
    assert.equal(database.leads.size, 1);
    assert.equal(database.outbox.length, 2);
    assert.deepEqual(database.outbox.map((row) => row.kind).sort(), ['confirmation', 'owner_notification']);
  });

  it('rejects invalid fields without writing a lead', async () => {
    const database = new FakeDatabase();
    const response = await worker.fetch(
      request({ ...validPayload, service: 'Unlisted service', consent: false }),
      makeEnv(database)
    );
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.ok(body.fields.service);
    assert.ok(body.fields.consent);
    assert.equal(database.leads.size, 0);
  });

  it('fails closed without email delivery configuration and does not consume rate limits', async () => {
    for (const setting of ['RESEND_API_KEY', 'FROM_EMAIL', 'OWNER_EMAIL', 'DELIVERY_VERIFIED']) {
      const database = new FakeDatabase();
      const env = makeEnv(database);
      delete env[setting];
      const response = await worker.fetch(request(validPayload), env);

      assert.equal(response.status, 503);
      assert.equal(database.rateCounts.size, 0);
      assert.equal(database.leads.size, 0);
    }
  });

  it('rejects oversized bodies before rate-limit or lead writes', async () => {
    const database = new FakeDatabase();
    const payload = JSON.stringify({ ...validPayload, message: 'x'.repeat(13 * 1024) });
    const response = await worker.fetch(
      request(validPayload, { body: payload }),
      makeEnv(database)
    );

    assert.equal(response.status, 413);
    assert.equal(database.rateCounts.size, 0);
    assert.equal(database.leads.size, 0);
  });

  it('applies the per-IP hourly limit before accepting more leads', async () => {
    const database = new FakeDatabase();
    const env = makeEnv(database);
    const responses = [];
    for (let index = 0; index < 6; index += 1) {
      responses.push(await worker.fetch(request(validPayload, { key: crypto.randomUUID() }), env));
    }

    assert.deepEqual(responses.map((response) => response.status), [202, 202, 202, 202, 202, 429]);
    assert.equal(database.leads.size, 5);
  });

  it('silently accepts a honeypot submission without storing or mailing it', async () => {
    const database = new FakeDatabase();
    const response = await worker.fetch(
      request({ ...validPayload, website: 'filled by a bot' }),
      makeEnv(database)
    );

    assert.equal(response.status, 202);
    assert.equal(database.leads.size, 0);
    assert.equal(database.outbox.length, 0);
  });

  it('sends queued confirmation and owner messages with provider idempotency keys', async () => {
    const database = new FakeDatabase();
    const env = makeEnv(database);
    await worker.fetch(request(validPayload), env);
    database.outbox.forEach((row) => {
      row.nextAttemptAt = 0;
    });

    const sent = [];
    originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      sent.push({ url, options });
      return new Response('{}', { status: 200 });
    };

    await runScheduled(env);

    assert.equal(database.outbox.length, 2);
    assert.equal(sent.length, 2);
    assert.ok(sent.every((item) => item.url === 'https://api.resend.com/emails'));
    assert.equal(new Set(sent.map((item) => item.options.headers['Idempotency-Key'])).size, 2);
    assert.ok(database.outbox.every((row) => row.status === 'sent'));
  });

  it('retries transient provider failures and stops permanent 4xx failures', async () => {
    originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response('{}', { status: 500 });
    const transientDatabase = new FakeDatabase();
    const transientEnv = makeEnv(transientDatabase);
    await worker.fetch(request(validPayload), transientEnv);
    transientDatabase.outbox.forEach((row) => { row.nextAttemptAt = 0; });
    await runScheduled(transientEnv);

    assert.ok(transientDatabase.outbox.every((row) => row.status === 'pending'));
    assert.ok(transientDatabase.outbox.every((row) => row.attempts === 1));

    globalThis.fetch = async () => new Response('{}', { status: 400 });
    const permanentDatabase = new FakeDatabase();
    const permanentEnv = makeEnv(permanentDatabase);
    await worker.fetch(request(validPayload), permanentEnv);
    permanentDatabase.outbox.forEach((row) => { row.nextAttemptAt = 0; });
    await runScheduled(permanentEnv);

    assert.ok(permanentDatabase.outbox.every((row) => row.status === 'failed'));
    assert.ok(permanentDatabase.outbox.every((row) => row.lastError === 'provider_http_400'));
  });
});

it('reports readiness only after schema access and verified email delivery', async () => {
  const path = new Request('https://intake.tradehax.net/health');
  const env=makeEnv();
  const missing = await worker.fetch(path, {...env,DELIVERY_VERIFIED:'false'});
  assert.equal(missing.status, 503);
  assert.deepEqual(await missing.json(), {ok:false,db:true,deliveryConfigured:false,rateLimiterConfigured:true});
  const ready = await worker.fetch(path,env);
  assert.equal(ready.status, 200);
  assert.deepEqual(await ready.json(), {ok:true,db:true,deliveryConfigured:true,rateLimiterConfigured:true});
  const offline = await worker.fetch(path,{...env,LEADS_DB:{prepare(){throw new Error("database offline")}}});
  assert.equal(offline.status,503);
  assert.equal((await offline.json()).db,false);
  const preflight = await worker.fetch(new Request(path.url,{method:"OPTIONS",headers:{Origin:origin}}),env);
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get("Access-Control-Allow-Methods"),"GET, OPTIONS");
});
