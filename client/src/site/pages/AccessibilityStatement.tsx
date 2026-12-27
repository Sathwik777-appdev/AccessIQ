import React from 'react';
import { CONTACT_EMAIL } from '../content';
import { usePageMeta } from '../hooks/usePageMeta';

const LAST_REVIEWED = '27 December 2026';

const SECTIONS: Array<{ title: string; body: React.ReactNode }> = [
  {
    title: 'Our commitment',
    body: (
      <p>
        An accessibility platform has to be usable by the people it exists to protect. We aim for this website and the
        AccessIQ application to conform to WCAG 2.2 Level AA and the accessibility requirements of GIGW 3.0.
      </p>
    ),
  },
  {
    title: 'What we’ve done',
    body: (
      <ul>
        <li>Semantic landmarks, a logical heading order and a skip link on every page.</li>
        <li>Every interactive control is reachable and operable by keyboard, with a visible focus indicator.</li>
        <li>Text and interface colours are chosen to meet AA contrast ratios; the palette was checked with the WCAG formula.</li>
        <li>Form fields have persistent labels; errors are described in text and linked to the field.</li>
        <li>Animation is reduced or removed when your system requests reduced motion.</li>
        <li>The application interface is available in English and Kannada.</li>
      </ul>
    ),
  },
  {
    title: 'Known limitations',
    body: (
      <ul>
        <li>
          Some dashboard visualisations, including 3D grade indicators and charts, convey information visually. The same
          figures are available as text and in table form nearby.
        </li>
        <li>Printed reports and certificates are generated from the browser; their PDF tagging depends on the browser used.</li>
      </ul>
    ),
  },
  {
    title: 'Feedback',
    body: (
      <p>
        If something on this website or in the application doesn’t work for you, tell us at{' '}
        <a href={`mailto:${CONTACT_EMAIL}?subject=Accessibility%20feedback`} className="link-underline font-semibold text-signal-deep">
          {CONTACT_EMAIL}
        </a>
        . Please include the page address and what you were trying to do. We treat accessibility issues as defects.
      </p>
    ),
  },
];

export const AccessibilityStatement: React.FC = () => {
  usePageMeta('Accessibility statement', 'How AccessIQ approaches accessibility on its own website and application, known limitations, and how to give feedback.');
  return (
    <article className="site-container pb-section pt-12 lg:pt-20">
      <div className="site-grid gap-y-8">
        <header className="col-span-full lg:col-span-8">
          <p className="meta-label">Accessibility statement</p>
          <h1 className="mt-8 font-display text-display-l font-extrabold text-ink">Holding ourselves to the same standard.</h1>
          <p className="mt-6 font-mono text-meta uppercase text-ink-3">Last reviewed {LAST_REVIEWED}</p>
        </header>
      </div>
      <div className="site-grid mt-16 border-t border-veil/15">
        {SECTIONS.map((section, i) => (
          <section key={section.title} className="col-span-full site-grid gap-y-4 border-b border-veil/10 py-10" aria-labelledby={`a11y-${i}`}>
            <h2 id={`a11y-${i}`} className="col-span-full font-display text-display-s font-extrabold text-ink lg:col-span-4">
              {section.title}
            </h2>
            <div className="col-span-full max-w-measure text-base leading-relaxed text-ink-2 lg:col-span-7 lg:col-start-6 [&_li]:border-t [&_li]:border-veil/[0.07] [&_li]:py-3 first:[&_li]:border-t-0 [&_ul]:-my-3">
              {section.body}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
};

export default AccessibilityStatement;
