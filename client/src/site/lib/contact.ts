import { CONTACT_EMAIL } from '../content';

export interface ContactRequest {
  name: string;
  email: string;
  organisation: string;
  organisationType: string;
  message: string;
}

export const ORGANISATION_TYPES = [
  'Business or startup',
  'Agency or freelancer',
  'Enterprise',
  'Government or public sector',
  'Education or non-profit',
  'Other',
] as const;

export function validateContact(values: ContactRequest): Partial<Record<keyof ContactRequest, string>> {
  const errors: Partial<Record<keyof ContactRequest, string>> = {};
  if (!values.name.trim()) errors.name = 'Enter your name.';
  if (!values.email.trim()) errors.email = 'Enter your work email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) errors.email = 'Enter an email address like name@department.gov.in.';
  if (!values.organisation.trim()) errors.organisation = 'Enter your organisation.';
  if (!values.organisationType) errors.organisationType = 'Choose the type of organisation.';
  if (values.message.trim().length < 10) errors.message = 'Tell us a little about what you need (at least 10 characters).';
  return errors;
}

/**
 * Frontend integration point for demo requests.
 * Today it hands the request to the visitor's email client; replace the body
 * with a POST to your CRM or API without touching the form UI.
 */
export async function submitContactRequest(values: ContactRequest): Promise<{ channel: 'email-client' }> {
  const subject = `Demo request — ${values.organisation.trim()}`;
  const body = [
    `Name: ${values.name.trim()}`,
    `Email: ${values.email.trim()}`,
    `Organisation: ${values.organisation.trim()} (${values.organisationType})`,
    '',
    values.message.trim(),
  ].join('\n');
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { channel: 'email-client' };
}
