import React, { useId, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { CONTACT_EMAIL } from '../content';
import { ContactRequest, ORGANISATION_TYPES, submitContactRequest, validateContact } from '../lib/contact';
import { usePageMeta } from '../hooks/usePageMeta';

const EMPTY: ContactRequest = { name: '', email: '', organisation: '', organisationType: '', message: '' };

interface FieldProps {
  name: keyof ContactRequest;
  label: string;
  error?: string;
  hint?: string;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => React.ReactNode;
}

const Field: React.FC<FieldProps> = ({ name, label, error, hint, children }) => {
  const id = `${useId()}-${name}`;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="meta-label mb-2 block">
        {label}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-2 text-xs text-ink-3">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-xs font-medium text-verdict-fail">
          {error}
        </p>
      )}
    </div>
  );
};

export const Contact: React.FC = () => {
  usePageMeta('Request a demo', 'Request a walkthrough of AccessIQ on your own website, or ask a question about web accessibility.');
  const [values, setValues] = useState<ContactRequest>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactRequest, string>>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent'>('idle');
  const formRef = useRef<HTMLFormElement>(null);

  const update = (key: keyof ContactRequest) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (errors[key]) setErrors((err) => ({ ...err, [key]: undefined }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateContact(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      // Move focus to the first invalid field
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setStatus('submitting');
    await submitContactRequest(values);
    setStatus('sent');
  };

  return (
    <section aria-labelledby="contact-title" className="site-container pb-section pt-12 lg:pt-20">
      <div className="site-grid gap-y-16">
        <div className="col-span-full lg:col-span-5">
          <p className="meta-label">Contact</p>
          <h1 id="contact-title" className="mt-8 font-display text-display-l font-extrabold text-ink [text-wrap:balance]">
            See AccessIQ on your own website.
          </h1>
          <p className="mt-8 max-w-measure text-lead text-ink-2">
            Tell us which websites you’re responsible for. We’ll arrange a walkthrough using real scans of your sites,
            not a scripted demo.
          </p>

          <ol className="mt-14 border-t border-veil/10">
            {[
              ['Share your sites', 'The websites you want scanned and what you need to report on.'],
              ['We scan them', 'WCAG 2.2 AA scans of the pages you share, so the conversation starts from real results.'],
              ['Walk through results', 'Priorities, remediation plan and the reports your stakeholders will see.'],
            ].map(([title, body], i) => (
              <li key={title} className="flex gap-6 border-b border-veil/10 py-6">
                <span className="font-mono text-meta text-signal">0{i + 1}</span>
                <span>
                  <span className="block font-semibold text-ink">{title}</span>
                  <span className="mt-1 block text-[0.9375rem] text-ink-2">{body}</span>
                </span>
              </li>
            ))}
          </ol>

          <p className="mt-10 text-[0.9375rem] text-ink-2">
            Prefer email?{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="link-underline font-semibold text-signal-deep">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>

        <div className="col-span-full lg:col-span-6 lg:col-start-7">
          <div className="glass-strong p-6 sm:p-10 lg:p-12">
            {status === 'sent' ? (
              <div role="status" className="animate-fade-up">
                <CheckCircle2 size={36} strokeWidth={1.5} className="text-verdict-pass" aria-hidden="true" />
                <h2 className="mt-6 font-display text-display-s font-extrabold text-ink">Your message is ready to send.</h2>
                <p className="mt-3 text-base leading-relaxed text-ink-2">
                  We’ve opened it in your email app, addressed to {CONTACT_EMAIL}. Press send there and we’ll reply to{' '}
                  <strong className="font-semibold text-ink">{values.email}</strong>.
                </p>
                <p className="mt-3 text-sm text-ink-3">If nothing opened, email us directly at the address above.</p>
                <button
                  type="button"
                  onClick={() => {
                    setValues(EMPTY);
                    setStatus('idle');
                  }}
                  className="site-btn-secondary mt-8"
                >
                  Start a new message
                </button>
              </div>
            ) : (
              <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-8">
                <h2 className="font-display text-display-s font-extrabold text-ink">Request a demo</h2>
                <div className="grid gap-8 sm:grid-cols-2">
                  <Field name="name" label="Full name" error={errors.name}>
                    {(p) => <input {...p} type="text" autoComplete="name" value={values.name} onChange={update('name')} className="site-field" />}
                  </Field>
                  <Field name="email" label="Work email" error={errors.email}>
                    {(p) => <input {...p} type="email" autoComplete="email" inputMode="email" value={values.email} onChange={update('email')} className="site-field" />}
                  </Field>
                </div>
                <div className="grid gap-8 sm:grid-cols-2">
                  <Field name="organisation" label="Organisation" error={errors.organisation}>
                    {(p) => <input {...p} type="text" autoComplete="organization" value={values.organisation} onChange={update('organisation')} className="site-field" />}
                  </Field>
                  <Field name="organisationType" label="Organisation type" error={errors.organisationType}>
                    {(p) => (
                      <select {...p} value={values.organisationType} onChange={update('organisationType')} className="site-field cursor-pointer">
                        <option value="" disabled>
                          Choose one
                        </option>
                        {ORGANISATION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                </div>
                <Field name="message" label="What do you need?" error={errors.message} hint="For example: the sites you manage and any compliance deadlines.">
                  {(p) => <textarea {...p} rows={5} value={values.message} onChange={update('message')} className="site-field resize-y" />}
                </Field>
                <div className="flex flex-col gap-4 border-t border-veil/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-ink-3">We use these details only to respond to your request.</p>
                  <button type="submit" disabled={status === 'submitting'} className="site-btn-primary">
                    {status === 'submitting' ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : null}
                    <span>Send request</span>
                    {status !== 'submitting' && <ArrowRight size={18} strokeWidth={1.75} className="btn-arrow" aria-hidden="true" />}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
