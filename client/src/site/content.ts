/**
 * Editorial content for the public website.
 * Kept separate from components so copy can move to a CMS later without touching layout.
 */

export const CONTACT_EMAIL =
  (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || 'contact@yugnext-ai.com';

/** The company that builds AccessIQ, shown in the footer. */
export const COMPANY_NAME = 'Yugnext-AI';
export const COMPANY_URL = 'https://www.yugnext-ai.com';

export const PRIMARY_NAV = [
  { to: '/platform', label: 'Platform' },
  { to: '/standards', label: 'Standards' },
  { to: '/app', label: 'Workspace' },
  { to: '/contact', label: 'Contact' },
] as const;

export const STANDARDS = [
  {
    code: 'WCAG 2.2',
    name: 'Web Content Accessibility Guidelines',
    body: 'W3C',
    summary:
      'The international technical standard. Level AA is the benchmark most public-sector policies point to, organised under four principles: perceivable, operable, understandable and robust.',
    href: 'https://www.w3.org/TR/WCAG22/',
  },
  {
    code: 'GIGW 3.0',
    name: 'Guidelines for Indian Government Websites',
    body: 'Government of India',
    summary:
      'Guidance for government websites and apps covering accessibility, usability, content and security. Its accessibility requirements build on WCAG.',
    href: 'https://guidelines.india.gov.in/',
  },
  {
    code: 'RPwD Act',
    name: 'Rights of Persons with Disabilities Act, 2016',
    body: 'Parliament of India',
    summary:
      'Places a duty on the government to make information and communication technology accessible, and on service providers to deliver services in line with notified accessibility rules.',
    href: 'https://www.indiacode.nic.in/handle/123456789/15939',
  },
  {
    code: 'IS 17802',
    name: 'Accessibility for ICT Products and Services',
    body: 'Bureau of Indian Standards',
    summary:
      'The Indian standard for accessible ICT, aligned with the European EN 301 549, covering web content, documents, software and hardware.',
    href: 'https://www.services.bis.gov.in/',
  },
] as const;

export const PROCESS_STEPS = [
  {
    verb: 'Paste',
    title: 'Drop in any link',
    body: 'A homepage, a checkout, a form deep inside your app — any public URL. No code snippet, plugin or install.',
  },
  {
    verb: 'Scan',
    title: 'Tested in a real browser',
    body: 'The page is loaded in a headless browser and checked against every WCAG 2.2 AA rule in the axe-core engine.',
  },
  {
    verb: 'Fix',
    title: 'Know exactly what to change',
    body: 'Every issue shows its severity, the WCAG criterion it breaks, the elements affected, and how to fix it.',
  },
  {
    verb: 'Re-scan',
    title: 'Prove it’s fixed',
    body: 'Scan again after a release. Compare the two runs to see what was resolved and catch anything that regressed.',
  },
] as const;

export const ROLES = [
  {
    id: 'developers',
    label: 'Developers',
    headline: 'Issues you can fix, not a lecture on guidelines.',
    points: [
      'The failing selector and HTML snippet for every issue',
      'Suggested code fixes with effort estimates',
      'Keyboard focus tracing to find traps and lost focus',
    ],
  },
  {
    id: 'design',
    label: 'Designers & content',
    headline: 'Catch contrast, labels and alt text before launch.',
    points: [
      'Colour-contrast failures with the measured ratio',
      'Palette tuner that suggests compliant colour pairs',
      'Vision simulator for low vision and colour blindness',
    ],
  },
  {
    id: 'owners',
    label: 'Owners & compliance',
    headline: 'Know where every site stands, and show progress.',
    points: [
      'Dashboard of every site you scan, with trend over time',
      'Before-and-after comparison of any two scans',
      'Printable reports, CSV exports and WCAG / GIGW mapping',
    ],
  },
] as const;

export const SCAN_CHECKS = [
  { name: 'Colour contrast', detail: 'Text and controls measured against the 4.5:1 and 3:1 thresholds.' },
  { name: 'Images & media', detail: 'Missing alt text, unnamed image buttons and SVGs, video without captions.' },
  { name: 'Forms', detail: 'Inputs and selects without labels, invalid autocomplete values.' },
  { name: 'Keyboard & focus', detail: 'Positive tabindex, unfocusable scroll areas, nested controls — plus a focus-order tracer.' },
  { name: 'ARIA & semantics', detail: 'Invalid roles and attributes, unnamed buttons and links.' },
  { name: 'Structure', detail: 'Page language, title, heading order, landmarks and list markup.' },
] as const;

export const FAQ = [
  {
    q: 'What exactly does a scan check?',
    a: 'AccessIQ loads the page in a real browser and runs the axe-core rule set for WCAG 2.2 Level AA — contrast, alt text, form labels, keyboard access, ARIA, page structure and more. Every issue is mapped to its WCAG success criterion and, where relevant, its GIGW 3.0 checkpoint.',
  },
  {
    q: 'Does a clean scan mean my site is fully accessible?',
    a: 'No. Automated testing reliably catches a large share of common failures, but not all of them — for example whether alt text is actually meaningful. Use the scan to fix the measurable issues fast, then test key journeys with a keyboard and a screen reader.',
  },
  {
    q: 'Can it scan a whole site, not just one page?',
    a: 'Yes. A single scan tests one URL; the domain crawl follows internal links and audits multiple pages of the same site in one run.',
  },
  {
    q: 'Can I scan pages on localhost or behind a login?',
    a: 'Scans run on our servers, so the page must be publicly reachable. Private network and localhost addresses are blocked for security.',
  },
  {
    q: 'What can I do with the results?',
    a: 'Open the full report, work through the prioritised fix list with suggested code, export to CSV, print a report, and re-scan later to compare before and after.',
  },
] as const;
