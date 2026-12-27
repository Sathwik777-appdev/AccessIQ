import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ContrastChecker } from '../components/ContrastChecker';
import { SectionHeading } from '../components/SectionHeading';
import { ButtonLink } from '../components/ButtonLink';
import { Reveal } from '../components/Reveal';
import { STANDARDS } from '../content';
import { usePageMeta } from '../hooks/usePageMeta';
import { AccentCanvas } from '../three/AccentCanvas';

const PRINCIPLES = [
  {
    letter: 'P',
    name: 'Perceivable',
    question: 'Can everyone take in the content?',
    examples: 'Text alternatives for images, captions for video, sufficient colour contrast, content that reflows when zoomed.',
  },
  {
    letter: 'O',
    name: 'Operable',
    question: 'Can everyone use the controls?',
    examples: 'Full keyboard access, visible focus, no keyboard traps, enough time to complete tasks, targets large enough to hit.',
  },
  {
    letter: 'U',
    name: 'Understandable',
    question: 'Can everyone follow it?',
    examples: 'Declared page language, labelled form fields, clear error messages, consistent navigation.',
  },
  {
    letter: 'R',
    name: 'Robust',
    question: 'Does it work with assistive technology?',
    examples: 'Valid markup, correct names, roles and states for custom controls, status messages that are announced.',
  },
];

const AUTOMATION = {
  catches: [
    'Colour contrast below the required ratio',
    'Images, buttons and links with no accessible name',
    'Form fields without associated labels',
    'Missing or invalid page language',
    'Invalid or misused ARIA attributes',
    'Duplicate IDs and broken heading structure',
  ],
  needsPeople: [
    'Whether alt text actually describes the image',
    'Whether focus order makes sense for the task',
    'Whether error messages are helpful',
    'How the page sounds in a real screen reader',
    'Captions and transcripts for media',
    'Plain-language and cognitive load',
  ],
};

export const Standards: React.FC = () => {
  usePageMeta(
    'Standards guide',
    'A plain-language guide to WCAG 2.2, GIGW 3.0, the RPwD Act 2016 and IS 17802 — with a free WCAG contrast checker.',
  );

  return (
    <>
      <div className="theme-navy navy-band -mt-[72px] pt-[72px]" data-nav-theme="navy">
      <header className="site-container pb-section pt-12 lg:pt-20">
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="meta-label">Standards guide</p>
            <h1 className="mt-8 font-display text-display-xl font-extrabold text-ink">
              The rules, <span className="text-gradient">in plain language.</span>
            </h1>
            <p className="mt-8 max-w-measure text-lead text-ink-2">
              What the main web accessibility standards ask for, how they relate to one another,
              and what automated testing can and can’t tell you.
            </p>
          </div>
          <figure className="order-first lg:order-none">
            <AccentCanvas variant="principles" className="mx-auto h-72 max-w-xl sm:h-96 lg:h-[30rem]" />
            <figcaption className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1 font-mono text-[11px] uppercase tracking-[0.1em] text-ink-3" aria-hidden="true">
              {[['#2DE0CF', 'Perceivable'], ['#5B9BFF', 'Operable'], ['#8B7CFF', 'Understandable'], ['#E9E36B', 'Robust']].map(([c, n]) => (
                <span key={n} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />{n}</span>
              ))}
            </figcaption>
          </figure>
        </div>
        <p className="mt-12 border-l-2 border-signal pl-4 text-sm text-ink-2">
          This guide is a summary for orientation, not legal advice. Always refer to the official text of each standard.
        </p>
      </header>
      </div>

      {/* POUR */}
      <section aria-labelledby="pour-title" className="py-section">
        <div className="site-container">
          <SectionHeading
            tone="dark"
            index="01"
            eyebrow="WCAG 2.2 in four words"
            id="pour-title"
            title="Perceivable, operable, understandable, robust."
            lead="Every WCAG success criterion sits under one of four principles. If you remember nothing else, remember these four questions."
          />
          <ol className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRINCIPLES.map((p, i) => (
              <Reveal as="li" key={p.name} delay={i * 80} className="glass glass-hover p-6 sm:p-8">
                <span className="font-display text-[5rem] font-extrabold leading-none text-aqua" aria-hidden="true">
                  {p.letter}
                </span>
                <h3 className="mt-8 text-lg font-bold text-ink">{p.name}</h3>
                <p className="mt-1 text-[0.9375rem] font-medium text-ink">{p.question}</p>
                <p className="mt-4 text-sm leading-relaxed text-ink-2">{p.examples}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Standards detail */}
      <section aria-labelledby="framework-title" className="site-container py-section">
        <SectionHeading
          index="02"
          eyebrow="The framework"
          id="framework-title"
          title="Four documents, one direction."
          lead="WCAG supplies the technical tests. GIGW and IS 17802 adopt and extend them for Indian government and ICT. The RPwD Act makes accessibility a legal duty."
        />
        <dl className="mt-16 border-t border-veil/15">
          {STANDARDS.map((s, i) => (
            <Reveal key={s.code} delay={i * 60} className="site-grid gap-y-3 border-b border-veil/10 py-10">
              <dt className="col-span-full lg:col-span-4">
                <span className="block font-display text-display-m font-extrabold text-ink">{s.code}</span>
                <span className="mt-2 block text-sm text-ink-2">{s.body}</span>
              </dt>
              <dd className="col-span-full lg:col-span-7 lg:col-start-6">
                <p className="text-base font-semibold text-ink">{s.name}</p>
                <p className="mt-3 max-w-measure text-base leading-relaxed text-ink-2">{s.summary}</p>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-signal-deep"
                >
                  <span className="link-underline">Read the official source</span>
                  <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </dd>
            </Reveal>
          ))}
        </dl>
      </section>

      {/* Contrast checker */}
      <section aria-labelledby="contrast-title" className="py-section">
        <div className="site-container">
          <SectionHeading
            index="03"
            eyebrow="Free tool"
            id="contrast-title"
            title="Check a colour pair against WCAG."
            lead="Low-contrast text is the single most common failure automated audits find. Test any pair here — it uses the same WCAG formula as the axe-core engine behind AccessIQ."
          />
          <div className="mt-14">
            <ContrastChecker />
          </div>
        </div>
      </section>

      {/* Automation limits */}
      <section aria-labelledby="automation-title" className="site-container py-section">
        <SectionHeading
          index="04"
          eyebrow="Honest limits"
          id="automation-title"
          title="What a scan can prove — and what it can’t."
        />
        <div className="mt-16 grid gap-4 md:grid-cols-2">
          {[
            { title: 'Automated audits reliably catch', items: AUTOMATION.catches, tone: 'text-verdict-pass' },
            { title: 'Still needs a person', items: AUTOMATION.needsPeople, tone: 'text-signal' },
          ].map((col) => (
            <div key={col.title} className="glass p-6 sm:p-10">
              <h3 className="font-display text-display-s font-extrabold text-ink">{col.title}</h3>
              <ul className="mt-8">
                {col.items.map((item) => (
                  <li key={item} className="flex gap-4 border-t border-veil/10 py-3.5 text-[0.9375rem] text-ink-2">
                    <span className={`font-mono text-meta ${col.tone}`} aria-hidden="true">
                      —
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-3 sm:flex-row">
          <ButtonLink to="/platform">See how AccessIQ helps</ButtonLink>
          <ButtonLink to="/contact" variant="secondary">
            Talk to us
          </ButtonLink>
        </div>
      </section>
    </>
  );
};

export default Standards;
