import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { budgets, limits, needs, organizations, parseBrief, questions, steps, timelines, writtenAnswers, type Errors, type Field, type Question } from '../brief';
import { turnstileTestKey } from '../site';
import './BriefForm.css';

interface Turnstile {
  render(el: HTMLElement, options: { sitekey: string; theme: 'light'; 'error-callback': () => void }): string;
  reset(id: string): void;
}
declare global {
  interface Window { turnstile?: Turnstile }
}

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const lastStep = steps.length - 1;
const fields = steps.flatMap((s) => s.fields);
const DRAFT = 'brief-draft'; // also cleared by src/pages/start/sent.astro

/** False when the form started so late that start.astro had already switched to the full form. */
const showsSteps = () => document.documentElement.classList.contains('js');

// A draft lasts only as long as the tab, so a reload doesn't lose it and a shared computer doesn't keep it.
// Browsers can refuse storage. The form then works as before, without a draft.
function saveDraft(form: HTMLFormElement, step: number) {
  const data = new FormData(form);
  const answers = Object.fromEntries(fields.map((f) => [f, data.get(f)]));
  try {
    sessionStorage.setItem(DRAFT, JSON.stringify({ step, answers }));
  } catch { /* no storage */ }
}

/** Fills in the fields that are still empty, and returns the step the visitor had reached. */
function restoreDraft(form: HTMLFormElement): number {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as { step: number; answers: Partial<Record<Field, string>> } | null;
    if (!draft) return 0;
    const typed = new FormData(form);
    for (const field of fields) {
      const saved = draft.answers[field];
      const control = form.elements.namedItem(field) as RadioNodeList | HTMLInputElement | null;
      if (saved && control && !typed.get(field)) control.value = saved;
    }
    return steps[draft.step] ? draft.step : 0;
  } catch {
    return 0;
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT);
  } catch { /* no storage */ }
}

function loadTurnstile(): Promise<Turnstile> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile missing')));
    script.onerror = () => reject(new Error('Turnstile blocked'));
    document.head.append(script);
  });
}

/**
 * Without JavaScript this is one long form that posts to /api/brief.
 * With it, the same form is shown one step at a time and sent in place.
 * If JavaScript arrives too late for that, it stays one long form.
 */
export default function BriefForm({ email, turnstileKey }: { email: string; turnstileKey: string }) {
  const form = useRef<HTMLFormElement>(null);
  const check = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const focusTarget = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    const reached = restoreDraft(form.current!);
    const need = new URLSearchParams(location.search).get('need');
    const option = form.current!.querySelector<HTMLInputElement>(`input[name="need"][value="${CSS.escape(need ?? '')}"]`);
    if (option && !answers().get('need')) option.checked = true;
    if (!showsSteps()) return;
    setStep(reached);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveDraft(form.current!, step);
  }, [ready, step]);

  // Moves focus after a render, so keyboard and screen reader users land on what changed.
  useEffect(() => {
    if (!focusTarget.current) return;
    document.querySelector<HTMLElement>(focusTarget.current)?.focus();
    focusTarget.current = null;
  });

  useEffect(() => {
    if (step !== lastStep || widget.current || !check.current) return;
    const el = check.current;
    const sitekey = ['localhost', '127.0.0.1'].includes(location.hostname) ? turnstileTestKey : turnstileKey;
    const blocked = () => setFailure('The spam check couldn’t load, so this form can’t be sent from your browser.');
    loadTurnstile()
      .then((turnstile) => {
        widget.current ??= turnstile.render(el, { sitekey, theme: 'light', 'error-callback': blocked });
      })
      .catch(blocked);
  }, [step, turnstileKey]);

  const answers = () => new FormData(form.current!);

  function showErrors(found: Errors) {
    const index = steps.findIndex((s) => s.fields.some((f) => found[f]));
    const field = steps[index]?.fields.find((f) => found[f]);
    setErrors(found);
    if (index >= 0) setStep(index);
    if (field) focusTarget.current = `.brief [name="${field}"]`;
  }

  function goTo(next: number) {
    setErrors({});
    setFailure(null);
    setStep(next);
    focusTarget.current = `#step-${next}`;
  }

  async function copyAnswers() {
    try {
      await navigator.clipboard.writeText(writtenAnswers(parseBrief(answers()).brief));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function submit(event: SyntheticEvent) {
    // Every step is on screen, so let the browser post the whole form, as it does without JavaScript.
    if (!showsSteps()) return;
    event.preventDefault();
    if (sending) return;
    const data = answers();
    const { brief, errors: all } = parseBrief(data);

    if (step < lastStep) {
      const here = Object.fromEntries(steps[step].fields.filter((f) => all[f]).map((f) => [f, all[f]])) as Errors;
      return Object.keys(here).length ? showErrors(here) : goTo(step + 1);
    }
    if (Object.keys(all).length) return showErrors(all);
    if (!data.get('cf-turnstile-response')) return setFailure('The spam check hasn’t finished yet. Give it a moment, then send again.');

    setSending(true);
    setCopied(false);
    setErrors({});
    setFailure(null);
    try {
      const response = await fetch('/api/brief', { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      const result = (await response.json()) as { ok: boolean; message?: string; errors?: Errors };
      if (result.ok) {
        clearDraft();
        focusTarget.current = '#sent';
        setSentTo(brief.email);
      } else {
        setFailure(result.message ?? 'Your brief wasn’t sent.');
        if (result.errors && Object.keys(result.errors).length) showErrors(result.errors);
      }
    } catch {
      setFailure('Your brief wasn’t sent. Check your connection and try again.');
    } finally {
      setSending(false);
      // Each spam check is good for one attempt.
      if (widget.current) window.turnstile?.reset(widget.current);
    }
  }

  if (sentTo) {
    return (
      <div className="brief brief-sent">
        <h1 id="sent" tabIndex={-1}>Your brief has arrived</h1>
        <p>You’ll get a reply at <strong>{sentTo}</strong> within 2 working days.</p>
        <p>If that address is wrong, or you left something out, write to <a href={`mailto:${email}`}>{email}</a>.</p>
      </div>
    );
  }

  const describe = (field: Field) => ({ 'aria-invalid': errors[field] ? true : undefined, 'aria-describedby': errors[field] ? `${field}-error` : undefined });
  const problemText = (field: Field) => errors[field] && <p className="field-error" id={`${field}-error`}>{errors[field]}</p>;

  const choices = (field: Field, label: string | null, options: Record<string, string>, notes: Record<string, string> = {}) => (
    <div className="field" role="radiogroup" aria-labelledby={label ? `${field}-label` : 'step-0'}>
      {label && <p className="label" id={`${field}-label`}>{label}</p>}
      {problemText(field)}
      <div className="choices">
        {Object.entries(options).map(([value, text]) => (
          <label key={value} className="choice">
            <input type="radio" name={field} value={value} required {...describe(field)} />
            <span>{text}{notes[value] && <small>{notes[value]}</small>}</span>
          </label>
        ))}
      </div>
    </div>
  );

  const optional = <span className="optional"> (optional)</span>;

  const question = (field: Question) => (
    <div className="field">
      <label className="label" htmlFor={field}>{questions[field].ask}{field !== 'problem' && optional}</label>
      <p className="hint" id={`${field}-hint`}>For example: {questions[field].example}</p>
      {problemText(field)}
      <textarea
        id={field}
        name={field}
        rows={field === 'problem' ? 5 : 3}
        required={field === 'problem'}
        maxLength={limits.answer}
        aria-invalid={errors[field] ? true : undefined}
        aria-describedby={`${field}-hint${errors[field] ? ` ${field}-error` : ''}`}
      />
    </div>
  );

  const input = (field: 'name' | 'email' | 'company' | 'phone', label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="field">
      <label className="label" htmlFor={field}>{label}{!props.required && optional}</label>
      {problemText(field)}
      <input id={field} name={field} maxLength={limits[field]} {...describe(field)} {...props} />
    </div>
  );

  const bodies = [
    <>
      {choices('need', null, needs, {
        custom: 'Designed and built around how you work.',
        application: 'An existing system, set up for your organization.',
        unsure: 'Describe the problem and get a suggestion.',
      })}
      {choices('organization', 'Who is it for?', organizations)}
    </>,
    <>
      <p className="hint step-note">Please leave out passwords and other people’s personal details.</p>
      {question('problem')}
      {question('workflow')}
      {question('users')}
    </>,
    <>
      {question('essentials')}
      {question('extras')}
      {question('reports')}
    </>,
    <>
      {question('existing')}
      {question('connections')}
      {question('setting')}
      {question('access')}
    </>,
    <>
      {choices('timeline', 'When do you need it?', timelines)}
      {choices('budget', 'What budget do you have in mind?', budgets)}
      {question('success')}
      {question('approver')}
    </>,
    <>
      {input('name', 'Your name', { autoComplete: 'name', required: true })}
      {input('email', 'Email', { type: 'email', autoComplete: 'email', required: true })}
      {input('company', 'Organization name', { autoComplete: 'organization' })}
      {input('phone', 'Phone', { type: 'tel', autoComplete: 'tel' })}
      <div className="trap" aria-hidden="true">
        <label>Leave this blank <input name="leave_blank" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div ref={check} className="spam-check" />
    </>,
  ];

  return (
    <form ref={form} className="brief" method="post" action="/api/brief" noValidate={ready} data-ready={ready || undefined} onInput={() => saveDraft(form.current!, step)} onSubmit={submit}>
      <p className="progress" aria-live="polite">Step {step + 1} of {steps.length}</p>
      {steps.map(({ title }, i) => (
        <fieldset key={title} className="step" data-active={i === step || undefined}>
          <legend><h2 id={`step-${i}`} tabIndex={-1}>{title}</h2></legend>
          {bodies[i]}
        </fieldset>
      ))}
      <div className="failure" role="alert">
        {failure && (
          <p>
            <strong>{failure}</strong> Your answers are still here. You can also email{' '}
            <a href={`mailto:${email}?subject=Brief`}>{email}</a>.{' '}
            <button type="button" className="copy" onClick={copyAnswers}>{copied ? 'Copied' : 'Copy my answers'}</button>
          </p>
        )}
      </div>
      <div className="actions">
        <button type="submit" className="button" disabled={sending}>
          <span className="when-stepped">{step < lastStep ? 'Continue' : sending ? 'Sending…' : 'Send brief'}</span>
          <span className="when-plain">Send brief</span>
        </button>
        {step > 0 && <button type="button" className="back" onClick={() => goTo(step - 1)} disabled={sending}>Back</button>}
      </div>
    </form>
  );
}
