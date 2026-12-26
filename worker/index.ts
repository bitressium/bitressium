// Runs only for /api/* (see wrangler.jsonc). Every page is a static file.
import { budgets, needs, organizations, parseBrief, questions, timelines, writtenAnswers, type Brief, type Errors, type Question } from '../src/brief';
import { site } from '../src/site';

export interface Env {
  EMAIL: { send(message: { to: string; from: { email: string; name: string }; replyTo: string; subject: string; text: string }): Promise<unknown> };
  BRIEF_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
  /** The inbox that receives briefs. Must be a verified destination address in Cloudflare. */
  BRIEF_INBOX: string;
  TURNSTILE_SECRET: string;
}

const MAX_BYTES = 512 * 1024;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname !== '/api/brief') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    return receiveBrief(request, env);
  },
};

async function receiveBrief(request: Request, env: Env): Promise<Response> {
  const wantsJson = request.headers.get('Accept')?.includes('application/json') ?? false;
  let written = '';
  const fail = (status: number, message: string, errors: Errors = {}) =>
    wantsJson ? Response.json({ ok: false, message, errors }, { status }) : errorPage(status, message, errors, written);

  // Browsers always send Origin on a form POST, so another site can't post here on a visitor's behalf.
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return fail(403, 'This form can only be sent from the Bitressium website.');

  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BYTES) return fail(413, 'That brief is too long to send here.');

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, 'The brief didn’t arrive in a readable form.');
  }

  const { brief, errors } = parseBrief(form);
  written = writtenAnswers(brief);

  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (!(await env.BRIEF_LIMIT.limit({ key: ip })).success) {
    return fail(429, 'Too many briefs were sent from your connection. Wait a minute and try again.');
  }

  if (Object.keys(errors).length > 0) return fail(422, 'Some answers need another look.', errors);

  // Turnstile needs JavaScript. Without it there is no token, and the brief is delivered marked as unverified.
  const token = form.get('cf-turnstile-response');
  const verified = typeof token === 'string' && token !== '';
  if (!verified && wantsJson) return fail(403, 'Finish the spam check, then send again.');
  // People never see this field, so an unverified brief that fills it in came from a bot. Answer as if it worked.
  if (!verified && form.get('leave_blank')) return succeed(wantsJson);
  if (verified && !(await passesTurnstile(token, ip, env))) {
    return fail(403, 'The spam check didn’t pass. Try it again, then send.');
  }

  try {
    await env.EMAIL.send({
      to: env.BRIEF_INBOX,
      from: { email: 'brief@bitressium.com', name: 'Bitressium brief' },
      replyTo: brief.email,
      subject: `${verified ? '' : '[Unverified] '}Brief from ${brief.name}: ${needs[brief.need]}`,
      text: emailText(brief, verified),
    });
  } catch (error) {
    // Log the reason, never the visitor's details.
    console.error('Brief email failed', error instanceof Error && 'code' in error ? error.code : String(error));
    return fail(502, 'Your brief wasn’t sent, because something went wrong on this site.');
  }
  return succeed(wantsJson);
}

function succeed(wantsJson: boolean): Response {
  return wantsJson ? Response.json({ ok: true }) : new Response(null, { status: 303, headers: { Location: '/start/sent' } });
}

async function passesTurnstile(token: string, ip: string, env: Env): Promise<boolean> {
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
    });
    return ((await response.json()) as { success?: boolean }).success === true;
  } catch {
    return false;
  }
}

function emailText(brief: Brief, verified: boolean): string {
  const skipped = (Object.keys(questions) as Question[]).filter((key) => !brief[key]).map((key) => questions[key].short);
  return [
    `Needs:         ${needs[brief.need]}`,
    `Organization:  ${organizations[brief.organization]}`,
    `Timeline:      ${timelines[brief.timeline]}`,
    `Budget:        ${budgets[brief.budget]}`,
    '',
    writtenAnswers(brief),
    '',
    ...(skipped.length ? [`Not answered: ${skipped.join(', ')}`, ''] : []),
    `Name:          ${brief.name}`,
    `Email:         ${brief.email}`,
    `Works for:     ${brief.company || 'not given'}`,
    `Phone:         ${brief.phone || 'not given'}`,
    '',
    'Replying to this email replies to them. They were promised a reply within 2 working days.',
    ...(verified ? [] : ['Sent from the plain form (JavaScript was off or slow to load), so the spam check could not run.']),
  ].join('\n');
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Shown only to visitors without JavaScript. Repeats everything they wrote so it is never lost. */
function errorPage(status: number, message: string, errors: Errors, written: string): Response {
  const list = Object.values(errors).map((e) => `<li>${escapeHtml(e)}</li>`).join('');
  const kept = written ? `<h2>What you wrote</h2><textarea rows="16" readonly aria-label="What you wrote">${escapeHtml(written)}</textarea>` : '';
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Brief not sent | Bitressium</title>
<style>body{max-width:40rem;margin:12vh auto;padding:0 1.25rem;font:1.0625rem/1.6 system-ui,sans-serif;color:#20214f}h1,h2{font-family:Georgia,serif;line-height:1.2}a{color:inherit}textarea{width:100%;font:inherit;padding:.75rem;border:1.5px solid #20214f;color:inherit}</style>
<h1>Your brief wasn’t sent</h1><p>${escapeHtml(message)}</p>${list ? `<ul>${list}</ul>` : ''}
<p>Use your browser’s Back button to return to your answers, or email <a href="mailto:${site.email}">${site.email}</a>.</p>${kept}</html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
