import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker, { type Env } from './index';

const answers = {
  need: 'custom',
  organization: 'school',
  problem: 'Enrollment is on paper.\nIt takes three weeks.',
  users: 'Two registrars',
  timeline: 'quarter',
  budget: 'unsure',
  name: 'Ana Cruz',
  email: 'ana@example.com',
  phone: '',
  'cf-turnstile-response': 'token',
};

const send = vi.fn();
const limit = vi.fn();
const verify = vi.fn();
const env: Env = { EMAIL: { send }, BRIEF_LIMIT: { limit }, BRIEF_INBOX: 'inbox@example.com', TURNSTILE_SECRET: 'secret' };

function post(changes: Partial<Record<keyof typeof answers | 'leave_blank', string>> = {}, headers: Record<string, string> = { Accept: 'application/json' }) {
  return worker.fetch(
    new Request('https://bitressium.com/api/brief', { method: 'POST', headers, body: new URLSearchParams({ ...answers, ...changes }) }),
    env,
  );
}
const withoutJs = { Accept: 'text/html' };

beforeEach(() => {
  send.mockReset().mockResolvedValue({ messageId: '1' });
  limit.mockReset().mockResolvedValue({ success: true });
  verify.mockReset().mockImplementation(async () => Response.json({ success: true }));
  vi.stubGlobal('fetch', verify);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe('sending a brief', () => {
  it('emails a valid brief to the inbox, with replies going to the sender', async () => {
    const response = await post();
    expect(await response.json()).toEqual({ ok: true });
    const message = send.mock.calls[0][0];
    expect(message).toMatchObject({ to: 'inbox@example.com', replyTo: 'ana@example.com', subject: 'Brief from Ana Cruz: A custom system' });
    expect(message.text).toContain('Enrollment is on paper.\nIt takes three weeks.');
    expect(message.text).toContain('School or university');
    expect(message.text).toContain('Who would use it\nTwo registrars');
    expect(message.text).toMatch(/Not answered: .*Reports and lists/);
  });

  it('names every missing answer and sends nothing', async () => {
    const response = await post({ need: '', organization: '', problem: ' ', timeline: '', budget: '', name: '', email: '' });
    expect(response.status).toBe(422);
    const { errors } = (await response.json()) as { errors: object };
    expect(Object.keys(errors).sort()).toEqual(['budget', 'email', 'name', 'need', 'organization', 'problem', 'timeline']);
    expect(send).not.toHaveBeenCalled();
  });

  it.each(['ana', 'ana@example', 'ana@@example.com', 'a b@example.com', 'ana@example.com, bob@example.com'])('rejects the email address %s', async (email) => {
    expect((await post({ email })).status).toBe(422);
    expect(send).not.toHaveBeenCalled();
  });

  it('needs only the problem out of the written questions', async () => {
    expect((await post({ users: '' })).status).toBe(200);
  });

  it('names a written answer that is too long', async () => {
    const response = await post({ users: 'x'.repeat(3001) });
    expect(response.status).toBe(422);
    expect(Object.keys(((await response.json()) as { errors: object }).errors)).toEqual(['users']);
  });

  it('rejects options that are not on the form', async () => {
    expect((await post({ need: 'constructor', budget: 'toString' })).status).toBe(422);
  });

  it('keeps line breaks in a name out of the subject', async () => {
    await post({ name: 'Ana\r\nBcc: everyone@example.com' });
    expect(send.mock.calls[0][0].subject).toBe('Brief from Ana Bcc: everyone@example.com: A custom system');
  });

  it('never reports success when the email fails', async () => {
    send.mockRejectedValue(Object.assign(new Error('no'), { code: 'E_DELIVERY_FAILED' }));
    const response = await post();
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ ok: false });
  });
});

describe('spam protection', () => {
  it('rejects a failed spam check', async () => {
    verify.mockImplementation(async () => Response.json({ success: false }));
    expect((await post()).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects when the spam check cannot be reached', async () => {
    verify.mockRejectedValue(new Error('offline'));
    expect((await post()).status).toBe(403);
  });

  it('requires the spam check when the form runs with JavaScript', async () => {
    expect((await post({ 'cf-turnstile-response': '' })).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it('limits how often one connection can send', async () => {
    limit.mockResolvedValue({ success: false });
    expect((await post()).status).toBe(429);
    expect(send).not.toHaveBeenCalled();
  });

  it('refuses briefs posted from another website', async () => {
    expect((await post({}, { Accept: 'application/json', Origin: 'https://elsewhere.example' })).status).toBe(403);
    expect((await post({}, { Accept: 'application/json', Origin: 'https://bitressium.com' })).status).toBe(200);
  });
});

describe('without JavaScript', () => {
  it('delivers the brief marked as unverified, then shows the confirmation page', async () => {
    const response = await post({ 'cf-turnstile-response': '' }, withoutJs);
    expect([response.status, response.headers.get('Location')]).toEqual([303, '/start/sent']);
    expect(send.mock.calls[0][0].subject).toMatch(/^\[Unverified\] /);
  });

  it('drops a brief that fills in the hidden field', async () => {
    expect((await post({ 'cf-turnstile-response': '', leave_blank: 'x' }, withoutJs)).status).toBe(303);
    expect(send).not.toHaveBeenCalled();
  });

  it('shows what was written, safely, when something goes wrong', async () => {
    const response = await post({ name: '', problem: '<script>alert(1)</script>' }, withoutJs);
    const html = await response.text();
    expect(response.status).toBe(422);
    expect(html).toContain('Enter your name.');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Two registrars');
    expect(html).not.toContain('<script>');
    expect(html).toContain('hello@bitressium.com');
  });
});

it('answers only POST /api/brief', async () => {
  expect((await worker.fetch(new Request('https://bitressium.com/api/brief'), env)).status).toBe(405);
  expect((await worker.fetch(new Request('https://bitressium.com/api/other'), env)).status).toBe(404);
});
